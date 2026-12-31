// The parser accepts keypad tokens only. Keep intermediate results at higher
// precision than the display so chained calculations do not reuse rounded text.
function createCalculator(Decimal) {
  const D = Decimal.clone({ precision: 48, maxE: 9999, minE: -9999 });
  const ops = ["+", "−", "×", "÷"];
  const number = (t) => typeof t === "string" && /^\d/.test(t);
  const complete = (t) => number(t) || [")", "%", "²"].includes(t);
  const format = (n) =>
    n.isZero() ? "0" : n.toSignificantDigits(15).toString();
  const fail = (message) => {
    throw Error(message);
  };
  function evaluate(ts) {
    let i = 0;
    function factor() {
      const t = ts[i++];
      let v,
        percent = false;
      if (t === "(") {
        v = sum();
        if (ts[i++] !== ")") fail("Close the bracket.");
      } else if (t === "√" || t === "neg") {
        const x = factor().v;
        if (t === "√" && x.isNegative() && !x.isZero())
          fail("A negative number has no real square root.");
        v = t === "√" ? x.sqrt() : x.negated();
      } else if (number(t)) v = new D(t);
      else fail("Complete the calculation.");
      while (ts[i] === "%" || ts[i] === "²") {
        percent = ts[i++] === "%";
        v = percent ? v.div(100) : v.times(v);
      }
      return { v, percent };
    }
    function product() {
      let left = factor();
      while (ts[i] === "×" || ts[i] === "÷") {
        const op = ts[i++],
          right = factor();
        if (op === "÷" && right.v.isZero()) fail("Cannot divide by zero.");
        left = {
          v: op === "×" ? left.v.times(right.v) : left.v.div(right.v),
          percent: false,
        };
      }
      return left;
    }
    function sum() {
      let total = product().v;
      while (ts[i] === "+" || ts[i] === "−") {
        const op = ts[i++],
          right = product();
        // A percentage added to or subtracted from a subtotal is relative to it.
        const x = right.percent ? total.times(right.v) : right.v;
        total = op === "+" ? total.plus(x) : total.minus(x);
      }
      return total;
    }
    const out = sum();
    if (i !== ts.length) fail("Check the brackets.");
    if (!out.isFinite() || Math.abs(out.e) > 999)
      fail("Number outside calculator range.");
    return out;
  }
  let tokens = [],
    history = "",
    done = false,
    error = "";
  const expression = () =>
    tokens
      .map((t) =>
        t === "neg"
          ? "−"
          : ops.includes(t)
            ? " " + t + " "
            : number(t) && t.length > 16
              ? format(new D(t))
              : t,
      )
      .join("");
  function state() {
    let value = "",
      warning = error;
    try {
      if (tokens.length)
        value = format(
          evaluate(ops.includes(tokens.at(-1)) ? tokens.slice(0, -1) : tokens),
        );
    } catch (e) {
      if (complete(tokens.at(-1)) && !tokens.includes("(")) warning = e.message;
    }
    return {
      line: done ? history : expression(),
      value: value || (!tokens.length ? "0" : "…"),
      error: warning,
    };
  }
  function operand() {
    let i = tokens.length - 1;
    while (i > 0 && ["%", "²"].includes(tokens[i])) i--;
    if (tokens[i] === ")") {
      let depth = 1;
      while (i > 0 && depth) {
        i--;
        if (tokens[i] === ")") depth++;
        if (tokens[i] === "(") depth--;
      }
    }
    while (i > 0 && ["neg", "√"].includes(tokens[i - 1])) i--;
    return i;
  }
  function press(k) {
    if (error && /^[0-9.]$/.test(k)) tokens = [];
    error = "";
    if (k === "AC") {
      tokens = [];
      done = false;
      return state();
    }
    if (k === "=") {
      if (!tokens.length || done) return state();
      try {
        const result = evaluate(tokens);
        history = expression() + " =";
        tokens =
          result.isNegative() && !result.isZero()
            ? ["neg", result.abs().toString()]
            : [result.toString()];
        done = true;
      } catch (e) {
        error = e.message;
      }
      return state();
    }
    if (done && (/^[0-9.]$/.test(k) || k === "(" || k === "⌫")) tokens = [];
    done = false;
    const last = tokens.at(-1);
    if (k === "⌫") {
      if (
        number(last) &&
        last.length > 1 &&
        !last.includes("e") &&
        last.length <= 15
      )
        tokens[tokens.length - 1] = last.slice(0, -1);
      else tokens.pop();
    } else if (tokens.length >= 100) error = "Press = before continuing.";
    else if (/^[0-9.]$/.test(k)) {
      if (number(last)) {
        if (k === "." && last.includes(".")) return state();
        if (last.includes("e") || last.replace(".", "").length >= 15)
          error = "Use up to 15 digits per number.";
        else
          tokens[tokens.length - 1] = last === "0" && k !== "." ? k : last + k;
      } else {
        if (complete(last)) tokens.push("×");
        tokens.push(k === "." ? "0." : k);
      }
    } else if (k === "(") {
      if (complete(last)) tokens.push("×");
      tokens.push(k);
    } else if (k === ")") {
      if (
        complete(last) &&
        tokens.filter((t) => t === "(").length >
          tokens.filter((t) => t === ")").length
      )
        tokens.push(k);
      else error = "Check the brackets.";
    } else if (k === "±" || k === "√") {
      const i = complete(last) ? operand() : tokens.length;
      if (k === "±" && last === "neg") tokens.pop();
      else if (k === "±" && tokens[i] === "neg") tokens.splice(i, 1);
      else if (k === "√" && complete(last)) {
        tokens.splice(i, 0, "(", "√", "(");
        tokens.push(")", ")");
      } else tokens.splice(i, 0, k === "±" ? "neg" : "√");
    } else if (k === "%" || k === "²") {
      if (complete(last)) {
        if (k === "²" && tokens[operand()] === "neg") {
          tokens.splice(operand(), 0, "(");
          tokens.push(")");
        }
        tokens.push(k);
      }
    } else if (ops.includes(k)) {
      if (complete(last)) tokens.push(k);
      else if (k === "−" && last !== "neg") tokens.push("neg");
      else if (ops.includes(last)) tokens[tokens.length - 1] = k;
    }
    return state();
  }
  return { press, state };
}
if (typeof module !== "undefined") module.exports = createCalculator;
