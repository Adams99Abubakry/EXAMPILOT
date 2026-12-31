const assert = require("node:assert/strict");
const create = require("./public/calculator");
const Decimal = require("./public/decimal");
const cases = [
  ["3±²=", "9"],
  ["2+3×4=", "14"],
  ["(2+3)×4=", "20"],
  ["0.1+0.2=", "0.3"],
  ["1÷3=×3=", "1"],
  ["200+10%=", "220"],
  ["200−10%=", "180"],
  ["200×10%=", "20"],
  ["50%=", "0.5"],
  ["2×−3=", "-6"],
  ["−8÷2=", "-4"],
  ["2(3+4)=", "14"],
  ["5×(4−7)=", "-15"],
  ["9√=", "3"],
  ["√81=", "9"],
  ["(3+1)²=", "16"],
  ["8÷4÷2=", "1"],
  ["7±+2=", "-5"],
  ["1..2+3=", "4.2"],
  ["12⌫3=", "13"],
  ["0.000001×1000000=", "1"],
  ["5+2=×4=", "28"],
  ["1÷0=4+5=", "9"],
  ["2+3=9=", "9"],
  ["999999999999999−1=", "999999999999998"],
];
for (const [keys, expected] of cases) {
  const calc = create(Decimal);
  for (const k of keys) calc.press(k);
  assert.equal(calc.state().value, expected, keys);
}
for (const keys of ["8÷0=", "9±√=", "(2+3=", "5+="]) {
  const calc = create(Decimal);
  for (const k of keys) calc.press(k);
  assert(calc.state().error, keys);
  assert.equal(calc.press("AC").value, "0");
}
console.log("PASS", cases.length, "calculations and 4 error cases");
