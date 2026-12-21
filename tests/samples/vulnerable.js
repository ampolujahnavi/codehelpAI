// Sample vulnerable JavaScript file for ESLint + Semgrep testing.
const apiKey = "hardcoded-demo-api-key-9876";

function renderUserInput(container, rawHtml) {
  container.innerHTML = rawHtml;
  eval(rawHtml);
  var unusedCounter = 42;
  if (unusedCounter == "42") {
    return true;
  }
  return false;
}
