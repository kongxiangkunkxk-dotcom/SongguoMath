// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "AcornCore",
    platforms: [.iOS(.v16), .macOS(.v13)],
    products: [.library(name: "AcornCore", targets: ["AcornCore"])],
    targets: [
        .target(name: "AcornCore", path: "AcornMath/Core", resources: [.process("Bank.json"),
            .process("Bank3.json"),
            .process("Bank4.json"),
            .process("Bank5.json"),
            .process("Bank6.json")]),
        .testTarget(name: "AcornCoreTests", dependencies: ["AcornCore"], path: "Tests")
    ]
)
