const funcUnderTest = require("../index");
describe("Example Test:", () => {
    test('My Test', async () => {
        let res = await funcUnderTest.contentTransform("test")
        expect(res).toBe("Success");
    });
});

