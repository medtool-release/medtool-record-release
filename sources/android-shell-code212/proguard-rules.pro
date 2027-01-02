
-keepattributes *Annotation*, InnerClasses, EnclosingMethod, SourceFile, LineNumberTable
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepclasseswithmembernames class * {
    native <methods>;
}
-keep class com.medtool.record.MainActivity$* { *; }
-dontwarn **
