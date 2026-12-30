# 一起改进松果数学

## 反馈一道题

请在 [Issues](https://github.com/kongxiangkunkxk-dotcom/SongguoMath/issues/new/choose) 中写明年级、上下册、单元、知识点和题干中的数字。给出你的算法或图示、期望结果和应用实际显示的结果。目录有差异时，可以写出课本的出版年份和单元名。不要上传教材扫描件、练习册原页或真实学生信息。

## 提交修改

1. 使用独立的测试进度。只提交自行创作或有权按本项目许可提供的材料。代码按 MIT，原创题文、讲解和插图按 CC BY 4.0。详见[授权范围](CONTENT-LICENSE.md)。
2. 调整二年级题目时查看 `Tools/upper.cjs`、`Tools/lower.cjs` 和 `Tools/make-bank.cjs`。其他年级的生成器在 `Tools/Grades`，其中 `a` 为上册、`b` 为下册。请保留旧题号和题意，避免让既有错题记录指向另一道题。必须变更时写清楚迁移方案。
3. 生成题库前先阅读 [README](README.md) 中的依赖说明。保持 Swift 和 Android 的同年级 JSON 逐字节一致。不要直接编辑生成的网页。
4. 用 Node.js 和 Python 3.10 以上版本运行下列命令。检查过程中不要给 Python 加 `-O`，否则部分断言会被跳过。

```sh
node Tools/build-preview.cjs
node Tools/test-core.cjs
node Android/tests/check-bank.cjs
python Tools/Grades/verify.py
```

5. 在受影响的客户端试做一轮。至少覆盖首答、提示后答对、跳过、退出重进和错题复习。写清做过哪些验证以及尚未验证的设备。
6. 提交前检查差异，排除签名材料、口令、本机路径、构建目录和学习记录。不要把真实儿童的姓名、联系方式、学校、照片或答题数据放入 Issue、日志或截图。涉及隐私的问题请勿在公开区贴出敏感内容。
