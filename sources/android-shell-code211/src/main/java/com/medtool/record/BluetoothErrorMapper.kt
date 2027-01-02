package com.medtool.record

import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothSocket
import java.io.IOException
import java.net.ConnectException
import java.net.SocketTimeoutException

object BluetoothErrorMapper {
    fun explain(error: Throwable?, adapter: BluetoothAdapter?): String {
        val raw = error?.message.orEmpty()
        return when {
            error is SecurityException || raw.contains("permission", ignoreCase = true) ->
                "蓝牙权限缺失或被系统拒绝，请在系统设置中允许附近的设备/蓝牙权限后重试"
            adapter == null ->
                "本机不支持蓝牙或蓝牙服务不可用"
            adapter?.isEnabled == false ->
                "蓝牙未开启，请先打开手机蓝牙并确认 HC-05 已通电"
            error is SocketTimeoutException || raw.contains("timeout", ignoreCase = true) || raw.contains("timed out", ignoreCase = true) ->
                "蓝牙连接超时：请靠近 HC-05，确认模块未被其他手机占用、电量正常且处于可配对状态"
            error is ConnectException || raw.contains("connection refused", ignoreCase = true) ->
                "蓝牙连接被拒绝：请确认 HC-05 已配对、未被其他设备占用，且串口/SPP 服务正常"
            raw.contains("Service discovery failed", ignoreCase = true) ->
                "未发现经典蓝牙 SPP 服务：请确认 HC-05 为经典蓝牙从机（不是 BLE）、已配对且通电"
            raw.contains("Socket failure occurred", ignoreCase = true) || raw.contains("connect failed", ignoreCase = true) ->
                "蓝牙连接失败：常见原因为设备未配对、未开机、距离过远、模块被占用或手机蓝牙协议异常；请重新配对并靠近设备后重试"
            error is IOException ->
                "蓝牙通信异常：请检查 HC-05 电源、配对状态、距离和串口连接"
            else ->
                "蓝牙连接失败，请检查蓝牙开关、配对、权限、设备电源和距离"
        }
    }
}
