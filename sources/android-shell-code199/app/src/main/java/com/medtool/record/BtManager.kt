package com.medtool.record

import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothSocket
import android.os.Handler
import android.os.Looper
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.util.UUID
import java.util.concurrent.LinkedBlockingQueue
import kotlin.random.Random

/**
 * 经典蓝牙 SPP 管理：负责连接 HC-05、按 9600 波特率安全节奏发送串口帧、解析 CH9329 回传帧。
 */
class BtManager(private val adapter: BluetoothAdapter?) {
    interface Listener {
        fun onStateChanged(connected: Boolean, message: String)
        fun onProgress(sent: Int, total: Int, finished: Boolean)
        fun onUplinkText(text: String)
        fun onLog(message: String)
    }

    private val SPP_UUID: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")
    private val main = Handler(Looper.getMainLooper())
    private var socket: BluetoothSocket? = null
    private var out: OutputStream? = null
    private var input: InputStream? = null
    private var readThread: Thread? = null

    private val sendQueue = LinkedBlockingQueue<ByteArray>()
    private var workerThread: Thread? = null
    @Volatile private var sending = false
    @Volatile var paused = false
    fun sendingState(): Boolean = sending
    @Volatile var connected = false
        private set
    @Volatile var deviceName: String = ""

    // 发送节奏参数（可配置）
    @Volatile var perKeyDelayMs: Long = 90L
    @Volatile var newlineDelayMs: Long = 220L
    @Volatile var jitterMs: Long = 40L
    @Volatile var hidPacketGapMs: Long = 55L

    private val uplink = Ch9329.UplinkAssembler()

    fun connect(device: BluetoothDevice, listener: Listener) {
        close(silent = true)
        Thread {
            try {
                adapter?.cancelDiscovery()
                val s = device.createRfcommSocketToServiceRecord(SPP_UUID)
                s.connect()
                socket = s
                out = s.outputStream
                input = s.inputStream
                connected = true
                deviceName = device.name ?: device.address
                main.post { listener.onStateChanged(true, "已连接：$deviceName") }
                startReader(listener)
            } catch (e: Exception) {
                close(silent = true)
                val raw = e.message ?: "未知错误"
                val friendly = BluetoothErrorMapper.explain(e, adapter)
                main.post {
                    listener.onStateChanged(false, "$friendly；原始错误：$raw")
                }
            }
        }.start()
    }

    private fun startReader(listener: Listener) {
        val rt = Thread {
            val buf = ByteArray(256)
            val acc = ByteArrayOutputStream()
            try {
                while (connected) {
                    val ins = input ?: break
                    val n = ins.read(buf)
                    if (n <= 0) continue
                    acc.write(buf, 0, n)
                    val raw = acc.toByteArray()
                    var pos = 0
                    while (pos < raw.size) {
                        if ((raw[pos].toInt() and 0xFF) != 0x57) { pos++; continue }
                        if (pos + 1 >= raw.size || (raw[pos + 1].toInt() and 0xFF) != 0xAB) { pos++; continue }
                        if (pos + 5 > raw.size) break
                        val len = raw[pos + 4].toInt() and 0xFF
                        val frameLen = 6 + len
                        if (pos + frameLen > raw.size) break
                        val cmd = raw[pos + 3].toInt() and 0xFF
                        val data = raw.copyOfRange(pos + 5, pos + 5 + len)
                        if (cmd == 0x87) {
                            val full = uplink.feed(data)
                            if (full != null) {
                                val text = String(full.second, Charsets.UTF_8)
                                main.post { listener.onUplinkText(text) }
                            }
                        }
                        pos += frameLen
                    }
                    val remain = raw.copyOfRange(pos, raw.size)
                    acc.reset()
                    acc.write(remain)
                    if (acc.size() > 4096) acc.reset()
                }
            } catch (_: Exception) {
            } finally {
                if (connected) {
                    connected = false
                    main.post { listener.onStateChanged(false, "蓝牙连接已断开") }
                }
            }
        }
        readThread = rt
        rt.start()
    }

    @Synchronized
    fun close(silent: Boolean = false) {
        sending = false
        sendQueue.clear()
        try { workerThread?.interrupt() } catch (_: Exception) {}
        try { readThread?.interrupt() } catch (_: Exception) {}
        try { input?.close() } catch (_: Exception) {}
        try { out?.close() } catch (_: Exception) {}
        try { socket?.close() } catch (_: Exception) {}
        workerThread = null
        readThread = null
        input = null
        outputClear()
        socket = null
        val was = connected
        connected = false
        if (!silent || was) {
            // caller 根据需要刷新状态
        }
    }

    private fun outputClear() { out = null }

    fun stopSending(listener: Listener? = null) {
        sending = false
        sendQueue.clear()
        listener?.onProgress(0, 0, true)
    }

    private fun writeRaw(bytes: ByteArray) {
        val o = out ?: throw IOException("蓝牙未连接")
        o.write(bytes)
        o.flush()
    }

    /** 打开记事本 / Word / WPS 快捷键序列（协议模式） */
    fun sendOpenCommand(appCmd: String, listener: Listener) {
        Thread {
            try {
                writeRaw(Ch9329.kbReport(Ch9329.MOD_LWIN, 0x15))
                Thread.sleep(80)
                writeRaw(Ch9329.kbReport(0))
                Thread.sleep(700)
                for (c in appCmd) {
                    val f = Ch9329.keySequenceFrames(c)
                    for (fr in f) { writeRaw(fr); Thread.sleep(45) }
                }
                writeRaw(Ch9329.kbReport(0, 0x28))
                Thread.sleep(40)
                writeRaw(Ch9329.kbReport(0))
                main.post { listener.onLog("已发送打开命令：$appCmd（请稍候确认光标在正文区）") }
            } catch (e: Exception) {
                main.post { listener.onLog("快捷键发送失败：${e.message}") }
            }
        }.start()
    }

    /**
     * 模式A：协议键盘模拟发送（仅适合英文数字标点；若开启 Alt Unicode 汉字则走小键盘编码）
     */
    fun sendByKeyboard(text: String, altUnicodeChinese: Boolean, listener: Listener) {
        if (!connected) { listener.onLog("蓝牙未连接，无法发送"); return }
        stopSending()
        sending = true
        paused = false
        val units = ArrayList<List<ByteArray>>()
        val delays = ArrayList<Long>()
        var skipped = 0
        for (ch in text) {
            when {
                ch == '\n' -> { units.add(Ch9329.keySequenceFrames('\n')); delays.add(newlineDelayMs) }
                ch == '\r' -> {}
                Ch9329.isAsciiSupported(ch) -> { units.add(Ch9329.keySequenceFrames(ch)); delays.add(perKeyDelayMs) }
                ch.code > 0x2E80 && altUnicodeChinese -> { units.add(Ch9329.unicodeAltFrames(ch)); delays.add(90L) }
                else -> skipped++
            }
        }
        if (skipped > 0) listener.onLog("注意：$skipped 个非键盘直输字符（如中文）已跳过，请改用【富文本/剪贴板通道】发送完整中文。")
        startWorker(units, delays, false, listener)
    }

    /**
     * 模式B：自定义 HID 剪贴板通道发送（支持完整中文与 RTF 格式，需电脑辅助程序运行 + CH9329 模式0）
     */
    fun sendByCustomHid(bytes: ByteArray, fmt: Int, listener: Listener) {
        if (!connected) { listener.onLog("蓝牙未连接，无法发送"); return }
        stopSending()
        sending = true
        paused = false
        val frames = Ch9329.buildCustomHidFrames(0x01, fmt, bytes)
        startCustomHidWorker(frames, listener)
    }

    private fun startWorker(units: List<List<ByteArray>>, delays: List<Long>, isHid: Boolean, listener: Listener) {
        val total = units.size
        val wt = Thread {
            var done = 0
            try {
                for (i in units.indices) {
                    if (!sending) break
                    while (paused && sending) Thread.sleep(150)
                    if (!sending) break
                    for (fr in units[i]) {
                        writeRaw(fr)
                        Thread.sleep(18)
                    }
                    done++
                    if (done % 5 == 0 || done == total) {
                        val d = done
                        main.post { listener.onProgress(d, total, d == total) }
                    }
                    val jit = if (jitterMs > 0) Random.nextInt(0, jitterMs.toInt() + 1) else 0
                    Thread.sleep(delays[i] + jit)
                }
            } catch (e: Exception) {
                main.post { listener.onLog("发送中断：${e.message}") }
            } finally {
                sending = false
            }
        }
        workerThread = wt
        wt.start()
    }

    private fun startCustomHidWorker(frames: List<ByteArray>, listener: Listener) {
        val total = frames.size
        val wt = Thread {
            var done = 0
            try {
                for (fr in frames) {
                    if (!sending) break
                    while (paused && sending) Thread.sleep(150)
                    if (!sending) break
                    writeRaw(fr)
                    done++
                    val d = done
                    main.post { listener.onProgress(d, total, d == total) }
                    Thread.sleep(hidPacketGapMs)
                }
            } catch (e: Exception) {
                main.post { listener.onLog("自定义HID发送中断：${e.message}（若当前为单键盘模式，请改用键盘模拟）") }
            } finally {
                sending = false
            }
        }
        workerThread = wt
        wt.start()
    }


    /** 多段自定义HID顺序发送：段间留足电脑写剪贴板并 Ctrl+V 的时间，避免超过255包上限 */
    fun sendSegmentsCustomHid(segmentsPayloads: List<ByteArray>, fmt: Int, listener: Listener) {
        if (!connected) { listener.onLog("蓝牙未连接，无法发送"); return }
        stopSending()
        sending = true
        paused = false
        val perSeg = segmentsPayloads.map { Ch9329.buildCustomHidFrames(0x01, fmt, it) }
        var totalFrames = 0
        for (lst in perSeg) totalFrames += lst.size
        val wt = Thread {
            var done = 0
            try {
                for (segIdx in perSeg.indices) {
                    for (fr in perSeg[segIdx]) {
                        if (!sending) break
                        while (paused && sending) Thread.sleep(150)
                        if (!sending) break
                        writeRaw(fr)
                        done++
                        val d = done
                        main.post { listener.onProgress(d, totalFrames, d == totalFrames) }
                        Thread.sleep(hidPacketGapMs)
                    }
                    if (sending && segIdx < perSeg.size - 1) Thread.sleep(3600L)
                }
            } catch (e: Exception) {
                main.post { listener.onLog("自定义HID发送中断：" + (e.message ?: "蓝牙中断")) }
            } finally {
                val wasCancelled = !sending
                sending = false
                main.post { listener.onProgress(if (wasCancelled) 0 else done, totalFrames, true) }
            }
        }
        workerThread = wt
        wt.start()
    }

    /** ASCII / 透传直发（适配 CH9329 串口通信模式1 ASCII 或 模式2 透传） */
    fun sendAsciiDirect(bytes: ByteArray, listener: Listener) {
        if (!connected) { listener.onLog("蓝牙未连接"); return }
        Thread {
            try {
                var off = 0
                while (off < bytes.size) {
                    val end = minOf(bytes.size, off + 32)
                    writeRaw(bytes.copyOfRange(off, end))
                    off = end
                    Thread.sleep(hidPacketGapMs)
                }
                main.post { listener.onLog("透传数据已发出（${bytes.size} 字节）") }
            } catch (e: Exception) {
                main.post { listener.onLog("透传发送失败：${e.message}") }
            }
        }.start()
    }
}
