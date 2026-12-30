import XCTest
#if SWIFT_PACKAGE
@testable import AcornCore
#else
@testable import AcornMath
#endif

final class PracticeTests: XCTestCase {
    private func perform(_ action: Action, _ state: inout Journey, _ bank: Bank,
                         file: StaticString = #filePath, line: UInt = #line) {
        let token = state.revision
        XCTAssertTrue(state.apply(action, token: token, bank: bank), file: file, line: line)
        XCTAssertTrue(state.isValid(bank: bank), file: file, line: line)
    }

    private func decoded(_ state: Journey) throws -> Journey {
        let data = try JSONEncoder().encode(state)
        return try JSONDecoder().decode(Journey.self, from: data)
    }

    func testTextbookDirectoryAndOptions() throws {
        let bank = try Bank.load()
        XCTAssertEqual(bank.units.count, 16)
        XCTAssertEqual(bank.levels.count, 95)
        XCTAssertEqual(bank.questions.count, 950)
        XCTAssertEqual(bank.units.map(\.page), [2,10,20,33,50,60,78,82,2,12,23,33,58,64,89,93])
        XCTAssertEqual(bank.units.map(\.book), Array(repeating: 0, count: 8) + Array(repeating: 1, count: 8))
        XCTAssertEqual(bank.units[0].name, "快乐购物")
        XCTAssertEqual(bank.units[8].name, "时间在哪里")
        for pool in bank.pools {
            XCTAssertEqual(pool.count, 10)
            for id in pool {
                let q = try XCTUnwrap(bank.questions[id])
                XCTAssertTrue(q.isValid)
                XCTAssertEqual(q.options.filter { $0 == q.answer }.count, 1)
            }
        }
    }

    func testEveryStageAndDoubleTap() throws {
        let bank = try Bank.load()
        var s = Journey()
        var seen = Set<String>()
        for _ in 0..<2 {
            for topic in bank.levels.indices {
                XCTAssertTrue(s.start(topic, bank: bank))
                let round = try XCTUnwrap(s.active)
                XCTAssertEqual(round.ids.count, 5)
                for id in round.ids {
                    let q = try XCTUnwrap(bank.questions[id])
                    XCTAssertTrue(seen.insert(id).inserted)
                    let before = s.revision
                    XCTAssertFalse(s.apply(.next, token: before, bank: bank))
                    perform(.pick(q.answer), &s, bank)
                    XCTAssertFalse(s.apply(.pick(q.answer), token: before, bank: bank))
                    let after = s.revision
                    XCTAssertFalse(s.apply(.pick(q.answer), token: after, bank: bank))
                    XCTAssertFalse(s.apply(.skip, token: after, bank: bank))
                    perform(.next, &s, bank)
                    XCTAssertFalse(s.apply(.next, token: after, bank: bank))
                }
                XCTAssertEqual(s.screen, .summary)
            }
        }
        let report = Report(try decoded(s), bank: bank)
        XCTAssertEqual(seen.count, 950)
        XCTAssertEqual(report.totals.right, 460)
        XCTAssertEqual(report.totals.rate, 100)
        XCTAssertEqual(report.badgeCount, 46)
        s.navigate(.map)
        s.changeVolume(0, bank: bank)
        let upper = Report(s, bank: bank)
        XCTAssertEqual(upper.badgeCount, 49)
        XCTAssertEqual(upper.totals.right, 490)
        XCTAssertTrue(report.entries.isEmpty)
    }

    func testMixedPracticeAndMastery() throws {
        let bank = try Bank.load()
        var s = Journey()
        XCTAssertNil(Report(s, bank: bank).totals.rate)
        XCTAssertTrue(s.start(0, bank: bank))
        let first = try XCTUnwrap(bank.questions[bank.pools[0][0]])
        let wrong = try XCTUnwrap(first.options.first { $0 != first.answer })
        perform(.pick(wrong), &s, bank)
        let wrongToken = s.revision
        XCTAssertFalse(s.apply(.pick(first.answer), token: wrongToken, bank: bank))
        s = try decoded(s)
        perform(.hint, &s, bank)
        let hinted = s.revision
        XCTAssertFalse(s.apply(.hint, token: hinted, bank: bank))
        XCTAssertFalse(s.apply(.pick(wrong), token: hinted, bank: bank))
        perform(.pick(first.answer), &s, bank)
        perform(.next, &s, bank)
        perform(.skip, &s, bank)
        perform(.next, &s, bank)
        perform(.hint, &s, bank)
        for index in 3...5 {
            let q = try XCTUnwrap(bank.questions[bank.pools[0][index - 1]])
            perform(.pick(q.answer), &s, bank)
            perform(.next, &s, bank)
        }
        let report = Report(s, bank: bank)
        XCTAssertEqual(report.badgeCount, 1)
        XCTAssertEqual(report.totals.first, 3)
        XCTAssertEqual(report.totals.right, 2)
        XCTAssertEqual(report.totals.rate, 67)
        XCTAssertEqual(report.totals.withHelp, 2)
        XCTAssertEqual(report.totals.hints, 2)
        XCTAssertEqual(report.totals.skipped, 1)
        XCTAssertEqual(report.totals.wrong, 1)
        XCTAssertEqual(report.pending, 1)
        XCTAssertTrue(s.start(0, kind: .focus, target: first.id, bank: bank))
        let focus = try XCTUnwrap(s.active)
        XCTAssertEqual(focus.ids.count, 3)
        XCTAssertEqual(focus.ids.first, first.id)
        for id in focus.ids {
            let q = try XCTUnwrap(bank.questions[id])
            XCTAssertEqual(q.topic, 0)
            perform(.pick(q.answer), &s, bank)
            perform(.next, &s, bank)
        }
        let updated = Report(try decoded(s), bank: bank)
        XCTAssertEqual(updated.totals.wrong, 1)
        XCTAssertEqual(updated.pending, 0)
        XCTAssertEqual(updated.entries.first(where: { $0.id == first.id })?.category, .solved)
    }

    func testSkipAllDoesNotUnlockBadge() throws {
        let bank = try Bank.load()
        var s = Journey()
        s.start(3, bank: bank)
        for _ in 0..<5 {
            perform(.skip, &s, bank)
            perform(.next, &s, bank)
        }
        let report = Report(s, bank: bank)
        XCTAssertEqual(report.badgeCount, 0)
        XCTAssertNil(report.totals.rate)
        XCTAssertEqual(report.totals.skipped, 5)
        XCTAssertEqual(report.totals.wrong, 0)
        XCTAssertEqual(report.entries.filter { $0.category == .skipped }.count, 5)
    }

    func testTwoWrongChoicesOneMistakeAndPausedResume() throws {
        let bank = try Bank.load()
        var s = Journey()
        s.start(2, bank: bank)
        let q = try XCTUnwrap(bank.questions[bank.pools[2][0]])
        let wrong = q.options.filter { $0 != q.answer }
        perform(.pick(wrong[0]), &s, bank)
        perform(.hint, &s, bank)
        perform(.pick(wrong[1]), &s, bank)
        XCTAssertEqual(Report(s, bank: bank).totals.wrong, 1)
        s.navigate(.book)
        s.start(2, kind: .review, target: q.id, bank: bank)
        perform(.pick(q.answer), &s, bank)
        perform(.next, &s, bank)
        s.navigate(.map)
        s.start(2, bank: bank)
        XCTAssertEqual(s.current, 0)
        perform(.next, &s, bank)
        XCTAssertEqual(Report(s, bank: bank).pending, 0)
        var corrupt = try decoded(s)
        corrupt.rounds[0].cursor = 99
        XCTAssertFalse(corrupt.isValid(bank: bank))
    }

    func testVolumesHaveIndependentReportsAndReview() throws {
        let bank = try Bank.load()
        var state = Journey()
        state.selectUnit(0, bank: bank)
        XCTAssertEqual(state.screen, .lessons)
        state.start(0, bank: bank)
        let q = try XCTUnwrap(bank.questions[bank.pools[0][0]])
        perform(.pick((q.answer + 1) % 4), &state, bank)
        state.navigate(.map)
        state.changeVolume(1, bank: bank)
        XCTAssertEqual(Report(state, bank: bank).pending, 0)
        XCTAssertNil(Report(state, bank: bank).totals.rate)
        state.selectUnit(8, bank: bank)
        XCTAssertEqual(state.unit, 8)
        state.start(49, bank: bank)
        let clock = try XCTUnwrap(bank.questions[bank.pools[49][0]])
        XCTAssertNotNil(clock.diagram)
        perform(.hint, &state, bank)
        perform(.pick(clock.answer), &state, bank)
        state.navigate(.report)
        state = try decoded(state)
        XCTAssertTrue(state.isValid(bank: bank))
        XCTAssertEqual(Report(state, bank: bank).totals.withHelp, 1)
        state.changeVolume(0, bank: bank)
        XCTAssertEqual(Report(state, bank: bank).pending, 1)
        XCTAssertEqual(Report(state, bank: bank).totals.hints, 0)
        XCTAssertTrue(state.start(0, bank: bank))
        XCTAssertEqual(state.active?.steps.first?.first, (q.answer + 1) % 4)
    }

    func testAllTextbooksAndSeparateRecords() throws {
        let totals = [[49, 46], [43, 48], [47, 45], [46, 45], [49, 46]]
        let unitCounts = [[8, 8], [7, 10], [8, 10], [9, 9], [10, 6]]
        let opening = ["快乐购物", "称量物体", "度量衡的故事", "激情奥运", "节约水资源"]
        let lower = ["时间在哪里", "年、月、日的奥秘", "观察物体（二）", "图形的运动（二）", "生活中的负数"]
        var files = Set<String>()
        var questions = Set<String>()
        for grade in Bank.grades {
            let bank = try Bank.load(grade: grade)
            XCTAssertEqual(bank.grade, grade)
            XCTAssertTrue(files.insert(bank.recordName).inserted)
            if grade == 2 { XCTAssertEqual(bank.recordName, "journey-jijiao-v2.json") }
            XCTAssertEqual(bank.firstUnit(in: 0)?.name, opening[grade - 2])
            XCTAssertEqual(bank.firstUnit(in: 1)?.name, lower[grade - 2])
            XCTAssertNil(bank.editionNote(0))
            XCTAssertEqual(bank.editionNote(1) != nil, grade >= 4)
            var state = Journey()
            for volume in 0...1 {
                state.navigate(.map)
                state.changeVolume(volume, bank: bank)
                let first = try XCTUnwrap(bank.firstUnit(in: volume))
                XCTAssertEqual(state.unit, first.id)
                let empty = Report(state, bank: bank)
                XCTAssertEqual(empty.sections.count, unitCounts[grade - 2][volume])
                XCTAssertEqual(empty.local.count, totals[grade - 2][volume])
                XCTAssertNil(empty.totals.rate)
                for skill in empty.local {
                    for _ in 0..<2 {
                        XCTAssertTrue(state.start(skill.id, bank: bank))
                        let round = try XCTUnwrap(state.active)
                        for id in round.ids {
                            let q = try XCTUnwrap(bank.questions[id])
                            XCTAssertTrue(questions.insert(id).inserted)
                            let token = state.revision
                            XCTAssertTrue(state.apply(.pick(q.answer), token: token, bank: bank))
                            XCTAssertFalse(state.apply(.pick(q.answer), token: token, bank: bank))
                            let nextToken = state.revision
                            XCTAssertTrue(state.apply(.next, token: nextToken, bank: bank))
                        }
                        XCTAssertEqual(state.screen, .summary)
                    }
                }
                let saved = try decoded(state)
                XCTAssertTrue(saved.isValid(bank: bank))
                let report = Report(saved, bank: bank)
                XCTAssertEqual(report.badgeCount, empty.local.count)
                XCTAssertEqual(report.totals.right, empty.local.count * 10)
                XCTAssertEqual(report.totals.rate, 100)
                XCTAssertTrue(report.entries.isEmpty)
            }
        }
        XCTAssertEqual(questions.count, 4640)
        XCTAssertEqual(files.count, 5)
        XCTAssertThrowsError(try Bank.load(grade: 7))
    }
}
