# 松果数学 · 冀教版二至六年级 · Android 2.0.0

## 平板上开始

1. 在安卓平板上下载签名 APK。已安装 1.0.0 的平板直接点「更新」，保留旧版进度。打开「文件」里的「下载」并点安装包，按系统提示安装。若学校或家长管理的设备限制安装，请由设备管理员处理。
2. 打开「松果数学」，先选二至六年级中的一个年级和上、下册，再按课本单元和知识点开始。也可以点「开始练习」，从本册当前关卡开始。
3. 试试二年级上册「快乐购物 → 分享购物快乐」和下册「时间在哪里 → 认识钟表」。按数字键 1–4 或字母键 A–D 也能选择答案。按返回键可回到单元，之后点「继续练习」接着答。
4. 每关 5 题。可以用一次提示，也可以在作答前跳过。没有倒计时，点「下一题」才继续。首次答错后能看提示再试或看解法。独立答对收集一颗松果，累计答对 3 题就能点亮该关徽章，提示后答对也计入通关。
5. 错题本可以重做原题，或以这道题为起点做 3 题同类练习。独立重做正确后归入「已掌握」。报告单独列出首答、提示、跳过和下一步建议。首答正确率按提示前独立答对次数除以独立作答次数计算，首答前就用提示或跳过的题不进入分母。复习会累积作答统计，历史错误不会被抹掉。

本应用依照冀教版公开目录编排，十册共 85 个单元或专题、464 个练习点、4,640 道原创练习，其中 754 道带图。每个练习点 10 题，完成两轮可覆盖。四至六年级下册请核对课本开篇，详见[课程和版本说明](CourseMap.md)。项目与出版社无隶属关系。

## 安装与隐私

- 包名为 `cn.songguo.jijiaomath`，版本号为 2.0.0，versionCode 为 2。最低 API 23，目标 API 36。采用 Java 和 Android 原生 View，未使用 WebView 或原生二进制库。单一 APK，安装后离线使用。
- 应用未声明 Android 权限，没有账号、联网、广告或统计 SDK。题库和图像随应用打包。只将本地练习过程写到本应用私有 SharedPreferences。应用关闭系统备份，并在数据提取规则中排除进度。
- 各年级的上下册分别统计。浏览器、iOS 和其他设备各自保存记录。卸载应用或清除应用数据会移除本机进度。已安装本次版本的设备，后续更新请保留相同包名和签名，增加 versionCode 后覆盖安装。
- 本次签名证书 SHA-256 为 `d87f28c87345bea94098360d7199493b1c1ae85018984c782f01b0d159e0e18e`。
- 本次交付的 APK SHA-256 为 `b9662399112254b2e2e036e46629acc00eb02d6ed6a2a712a7b36d200dbfa528`。自行重建时，签名、归档时间等信息可能不同。

## 更新遇到问题

若系统提示签名不一致，先确认这是松果数学 1.0.0 原签名安装包的升级。不要卸载旧版来强行安装，卸载会清除本机练习记录。若应用已经是更高版本，请不要降级。受管理设备的安装由设备管理员决定。

## 源码和构建

`app/src/main/java/cn/songguo/jijiaomath` 中的 Course 读取并验证课程，Practice 管理闯关、错题、进度与报告，Forest 管理生命周期、无障碍和视图样式，MainActivity 组织各个页面。题库位于 `app/src/main/assets` 中的 `bank.json` 和 `bank3.json` 至 `bank6.json`。图片在 `app/src/main/res`。应用无第三方运行时依赖。

进入解压后的 `Android` 子目录，再运行以下命令。需要 JDK 17、Python 3.10 或更新版本、Android SDK Platform 36 和 Build Tools 36.0.0。请将 JAVA_HOME 和 ANDROID_SDK_ROOT 指向本机安装目录。命令示例使用 PowerShell 7。构建程序使用本机工具，不会下载依赖。

第一次自行构建可以在源码目录之外生成个人测试签名密钥。请保管好密钥和密码，勿随源码分发。本次随附源码不包含签名密钥。使用新密钥签名的安装包无法直接更新已安装的原签名版本，请用另一个测试环境。

```powershell
$key = Join-Path $HOME 'songguo-personal.p12'
& "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -storetype PKCS12 -keystore $key -alias songguo -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Personal Math Build"
```

如果你已经有自己的同名签名密钥，跳过生成步骤，把 `$key` 设为你的密钥路径。PKCS12 存储和私钥使用相同密码。

```powershell
$secret = Read-Host '输入本地密钥密码' -AsSecureString
try {
    $env:SG_STOREPASS = [System.Net.NetworkCredential]::new('local',$secret).Password
    python tools/build.py --keystore "$key" --alias songguo --out build/SongguoMath-2.0.0.apk
    if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
} finally {
    $env:SG_STOREPASS = $null
    $secret.Dispose()
}
```

构建程序使用 [AAPT2](https://developer.android.com/tools/aapt2) 编译资源，使用 javac 和 [D8](https://developer.android.com/tools/d8) 生成 DEX，并调用 zipalign 与 [apksigner](https://developer.android.com/tools/apksigner) 对齐、签名及验证。它还对比打包前后的题库并检查包名、权限、入口和文件清单。

## 独立复测

若本机安装了 Node.js 18 或更新版本，可以在本目录运行 `node tests/check-bank.cjs`。该脚本复核二年级题库。另运行 `python ../Tools/Grades/verify.py` 复核十册数据和新增 3,690 道题的答案。运行时不依赖网页版本。

JVM 版逻辑测试使用独立的 `org.json:json:20250517` 测试依赖，来替代设备内置的 org.json。可从 [Maven Central](https://repo.maven.apache.org/maven2/org/json/json/20250517/) 获取。JAR 文件无需放入应用目录，也不参与 APK 构建。下载后先核对 SHA-256。

```powershell
$jar = Join-Path $HOME 'json-20250517.jar'
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $jar).Hash -ne '3EA61B2A06E31EDF1C91134FE9106B0EBB16628BE169F3DB75BC7A2B06B45796') { throw 'Check jar hash' }
$src = 'app/src/main/java/cn/songguo/jijiaomath'
New-Item -ItemType Directory -Path build/tests -Force | Out-Null
& "$env:JAVA_HOME\bin\javac.exe" -encoding UTF-8 --release 8 -cp $jar -d build/tests "$src/Course.java" "$src/Practice.java" tests/PracticeTest.java
if ($LASTEXITCODE -ne 0) { throw 'Test compilation failed' }
$banks = @(Get-ChildItem -LiteralPath app/src/main/assets -Filter 'bank*.json' | Sort-Object Name | Select-Object -ExpandProperty FullName)
& "$env:JAVA_HOME\bin\java.exe" -Xmx768m -cp "build/tests;$jar" cn.songguo.jijiaomath.PracticeTest @banks
```

安装验收结果见 [Android 验收记录](Acceptance.md)。
