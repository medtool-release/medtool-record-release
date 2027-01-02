package com.medtool.record

import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * 依据《病历书写基本规范》（卫医政发〔2010〕11号）结构要求生成规范草稿。
 * 规则：只填入用户明确提供的信息，未提供的项目一律以【请补充】占位，绝不编造检查结果与数值。
 */
object TemplateGen {
    val DOC_TYPES = arrayOf(
        "首次病程记录",
        "日常病程记录",
        "病情告知谈话记录",
        "抢救记录",
        "特殊检查/治疗知情告知",
        "自定义普通文书"
    )

    data class Input(
        val name: String,
        val sexAge: String,
        val dept: String,
        val hospNo: String,
        val brief: String,
        val diagnosis: String,
        val exam: String,
        val docType: String
    )

    private fun now(): String = SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.getDefault()).format(Date())

    private fun v(s: String): String = if (s.isBlank()) "【请补充】" else s.trim()

    fun build(input: Input): String {
        val time = now()
        return when (input.docType) {
            DOC_TYPES[0] -> buildFirstProgress(input, time)
            DOC_TYPES[1] -> buildDailyProgress(input, time)
            DOC_TYPES[2] -> buildTalk(input, time)
            DOC_TYPES[3] -> buildRescue(input, time)
            DOC_TYPES[4] -> buildConsent(input, time)
            else -> buildPlain(input, time)
        }
    }

    private fun headerPatient(input: Input): String =
        "患者：${v(input.name)}　${v(input.sexAge)}" +
                "　科室/床号：${v(input.dept)}" +
                "　住院号：${v(input.hospNo)}"

    private fun buildFirstProgress(i: Input, time: String): String = buildString {
        appendLine("首次病程记录")
        appendLine("记录时间：$time")
        appendLine(headerPatient(i))
        appendLine()
        appendLine("一、病例特点")
        appendLine("1. 病史摘要：${v(i.brief)}")
        appendLine("2. 体格检查及辅助检查：${v(i.exam)}")
        appendLine("二、初步诊断")
        appendLine(v(i.diagnosis))
        appendLine("三、诊断依据及鉴别诊断")
        appendLine("【请结合症状、体征及辅助检查书写诊断依据，并与相关鉴别疾病作鉴别说明】")
        appendLine("四、诊疗计划")
        appendLine("1. 护理级别与饮食：【请补充】")
        appendLine("2. 完善检查：【请补充】")
        appendLine("3. 治疗措施：【请补充】")
        appendLine("4. 病情观察与告知：向患者/家属交代病情，密切观察生命体征变化。")
        appendLine()
        appendLine("医师签名：____________")
    }

    private fun buildDailyProgress(i: Input, time: String): String = buildString {
        appendLine("病程记录")
        appendLine("记录时间：$time")
        appendLine(headerPatient(i))
        appendLine()
        appendLine("一、病情记录（症状、体征及辅助检查变化）")
        appendLine(v(i.brief))
        appendLine(v(i.exam).let { if (it == "【请补充】") it else "辅助检查：$it" })
        appendLine("二、病情分析与处理")
        appendLine("目前诊断：${v(i.diagnosis)}")
        appendLine("处理意见：【请补充治疗调整、医嘱变更及其理由】")
        appendLine("三、疗效观察及注意事项")
        appendLine("【请补充疗效反应、不良反应及后续观察要点】")
        appendLine()
        appendLine("医师签名：____________")
    }

    private fun buildTalk(i: Input, time: String): String = buildString {
        appendLine("病情告知谈话记录")
        appendLine("谈话时间：$time")
        appendLine(headerPatient(i))
        append("谈话地点：【请补充】　主管医师：【请签名】　患方谈话对象及关系：")
        appendLine("【请补充姓名及与患者关系】")
        appendLine()
        appendLine("一、目前诊断与病情评估")
        appendLine("初步诊断：${v(i.diagnosis)}")
        appendLine("病情摘要：${v(i.brief)}")
        appendLine("二、拟采取的诊疗措施及必要性")
        appendLine("【请说明拟行检查、治疗方案及预期目的】")
        appendLine("三、主要风险、并发症及预后（已逐项口头告知）")
        appendLine("1. 疾病本身进展、加重及不可预见的风险；【请结合本患者具体病情补充】")
        appendLine("2. 拟行检查/治疗相关风险、常见并发症及严重后果；【请补充】")
        appendLine("3. 必要时可能调整治疗方案或转入更高级别监护/抢救，产生相应医疗费用。")
        appendLine("四、可选择的替代方案及利弊")
        appendLine("【请列出备选方案、各自优缺点及不治疗的后果】")
        appendLine("五、患方意见")
        appendLine("已向患方说明上述内容，患方表示：□理解并同意　□理解但拒绝（另签拒绝治疗相关文书）　□其他：________")
        appendLine("患方补充意见：________________________________")
        appendLine()
        appendLine("主管医师签名：____________")
        appendLine("患方签名（本人/法定代理人/近亲属）：____________　与患者关系：________")
        appendLine("注：病危（重）通知书、特殊检查/治疗同意书等依法需单独签署的文件，请另行规范签署。本记录须经医师及患方核实签名后生效。")
    }

    private fun buildRescue(i: Input, time: String): String = buildString {
        appendLine("抢救记录")
        appendLine("记录时间：$time（精确到分钟，请核对实际抢救起止时间）")
        appendLine(headerPatient(i))
        appendLine("抢救开始时间：【请补充，精确到分钟】　抢救结束时间：【请补充】")
        appendLine()
        appendLine("一、病情变化及抢救指征")
        appendLine(v(i.brief))
        appendLine("二、抢救措施与经过（按时间顺序记录用药名称、剂量、途径及操作）")
        appendLine("1. 气道与呼吸支持：【请补充】")
        appendLine("2. 循环支持及用药：【请补充】")
        appendLine("3. 其他处置与监测：【请补充】")
        appendLine("三、抢救结果/转归")
        appendLine("□抢救成功，继续观察治疗　□病情好转　□抢救无效死亡（另按规范记录）　□其他：________")
        appendLine("四、参加抢救人员")
        appendLine("【请补充参加抢救的医务人员姓名及专业技术职务】")
        appendLine("五、向患方告知情况")
        appendLine("已向患方通报病情及抢救情况，患方知情（签字见相应告知文书）。")
        appendLine()
        appendLine("记录医师签名：____________")
        appendLine("注：因抢救急危患者未能及时书写病历的，应当在抢救结束后6小时内据实补记，并加以注明。")
    }

    private fun buildConsent(i: Input, time: String): String = buildString {
        appendLine("特殊检查/特殊治疗知情告知记录（草稿）")
        appendLine("日期：$time")
        appendLine(headerPatient(i))
        appendLine("拟行项目：【请填写特殊检查/治疗名称】")
        appendLine("一、目前诊断：${v(i.diagnosis)}")
        appendLine("二、相关病情及检查指征：${v(i.brief)}")
        appendLine("三、检查/治疗必要性及预期获益：【请补充】")
        appendLine("四、常见及主要风险、并发症：【请逐项填写具体风险，不可泛泛而谈】")
        appendLine("五、替代方案及不实施的后果：【请补充】")
        appendLine("六、患方意见：已阅读并听取说明，□同意　□不同意")
        appendLine()
        appendLine("医师签名：____________　患方签名：____________　日期：________")
    }

    private fun buildPlain(i: Input, time: String): String = buildString {
        if (i.brief.isNotBlank()) append(i.brief.trim())
        if (i.diagnosis.isNotBlank()) {
            if (isNotEmpty()) append("\n")
            append("初步诊断：${i.diagnosis.trim()}")
        }
        if (isEmpty()) append("【请在此输入要发送的文字】")
        if (time.isNotEmpty()) append("")
    }

    fun buildAiPrompt(i: Input): String {
        val sys = "你是临床医师，严格遵守《病历书写基本规范》书写医疗文书草稿。要求：1) 客观、规范、简洁，使用规范医学术语；2) 严禁编造用户未提供的检查结果、生命体征数值、用药剂量或查体发现，缺失内容一律用【请补充】占位；3) 谈话记录必须包含病情说明、风险告知、替代方案及知情沟通要点和医患签名栏；4) 只输出文书正文，不使用Markdown格式符号。"
        val user = buildString {
            appendLine("文书类型：${i.docType}")
            appendLine("患者姓名：${v(i.name)}，性别年龄：${v(i.sexAge)}，科室/床号：${v(i.dept)}，住院号：${v(i.hospNo)}")
            appendLine("简要病情/主诉病史要点：${v(i.brief)}")
            appendLine("初步诊断：${v(i.diagnosis)}")
            appendLine("查体/辅助检查要点：${v(i.exam)}")
            append("请据此生成符合规范结构的文书草稿。")
        }
        return sys + "\n===\n" + user
    }
}
