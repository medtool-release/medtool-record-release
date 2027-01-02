package com.medtool.record

import android.app.Application
import android.content.Intent
import android.os.Process
import java.io.PrintWriter
import java.io.StringWriter

class MedApp : Application() {
    override fun onCreate() {
        super.onCreate()
        Thread.setDefaultUncaughtExceptionHandler { _, throwable ->
            val writer = StringWriter()
            throwable.printStackTrace(PrintWriter(writer))
            val intent = Intent(this, CrashActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK)
                .putExtra(CrashActivity.EXTRA_STACK, writer.toString())
            try {
                startActivity(intent)
            } catch (_: Throwable) {
                // 崩溃页本身也失败时，至少避免进程无提示消失。
            }
            Process.killProcess(Process.myPid())
        }
    }
}
