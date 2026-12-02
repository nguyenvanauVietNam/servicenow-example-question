"use strict";
const app = document.getElementById("app");
const code = new URLSearchParams(location.search).get("cert");
const data = certificationPractice.find(certification => certification.code === code);

if (data) {
  document.documentElement.lang = "en";
  document.title = data.title + " | ServiceNow practice";
  const badge = document.getElementById("cert-code");
  badge.textContent = data.code;
  badge.hidden = false;
  runPractice(data);
} else {
  app.innerHTML = '<h1>Bộ đề ServiceNow</h1>' +
    '<p class="sub intro">Câu hỏi luyện tập tự biên soạn bằng Anh–Việt. Mỗi đề có đồng hồ, lưu tiến độ và giải thích đáp án sau khi nộp.</p>' +
    '<div class="catalog">' + certificationPractice.map(certification =>
      '<a class="card" href="./index.html?cert=' + encodeURIComponent(certification.code) + '">' +
      '<span>' + escapeHtml(certification.code) + '</span><h2 lang="en">' + escapeHtml(certification.title) + '</h2>' +
      '<p class="sub">' + certification.exams.length + ' đề mô phỏng · ' + certification.count + ' câu mỗi đề · ' + certification.minutes + ' phút</p></a>'
    ).join("") + '</div>';
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}

function runPractice(data) {
  const confirm = document.getElementById("confirm");
  const storageKey = "servicenow-practice:" + data.release + ":" + data.code;
  const letters = "ABCD";
  const html = escapeHtml;
  const bi = pair => '<span lang="en">' + html(pair[0]) + '</span><span class="vi" lang="vi">' + html(pair[1]) + '</span>';
  let saved = {};
  let storageAvailable = true;
  try {
    const raw = localStorage.getItem(storageKey);
    saved = raw ? JSON.parse(raw) : {};
    if (!saved || typeof saved !== "object") saved = {};
  } catch { storageAvailable = false; }
  let active = null;
  let state = null;
  let view = "home";
  let studyOpen = false;
  let resultFilter = "all";
  let resultDomain = "all";

  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify(saved)); }
    catch { storageAvailable = false; }
  }
  function home() {
    view = "home";
    app.innerHTML = '<h1>' + html(data.title) + '</h1><p class="sub">' + data.count + ' questions · ' + data.minutes + ' minutes per exam <span class="vi" lang="vi">' + data.count + ' câu · ' + data.minutes + ' phút mỗi đề mô phỏng</span></p>' +
      (!storageAvailable ? '<p role="status">Progress can be saved only while this tab stays open. / Trình duyệt chỉ giữ tiến độ khi tab còn mở.</p>' : '') +
      '<div class="forms">' + data.exams.map((exam, index) => {
        const previous = saved[exam.id];
        const action = previous?.submitted ? "View result / Xem kết quả" : previous ? "Resume / Tiếp tục" : "Start / Bắt đầu";
        return '<section class="card"><h2>Mock Exam ' + (index + 1) + '</h2><p lang="vi">Đề mô phỏng ' + (index + 1) + '</p><div class="actions"><button class="btn primary" data-open="' + index + '">' + action + '</button></div></section>';
      }).join("") + '</div>' + coverage() + study() + '<p class="sub"><a href="' + html(data.guide) + '" target="_blank" rel="noopener">Official exam blueprint / Cấu trúc thi chính thức</a></p>';
  }
  function coverage() {
    const report = data.coverageReport;
    return '<details class="card" lang="vi"><summary>Độ bao phủ blueprint · ' + report.length + ' mục trong mỗi đề</summary>' +
      '<p class="sub">Mỗi ô ghi số câu trong đề dùng để luyện mục tương ứng trong phần Exam Scope của ServiceNow.</p>' +
      '<div class="coverage-table"><table class="stats"><thead><tr><th scope="col">Mục trong blueprint</th>' +
      data.exams.map((_, index) => '<th scope="col">Đề ' + (index + 1) + '</th>').join("") + '</tr></thead>' +
      data.domains.map((domain, index) =>
        '<tbody><tr class="coverage-domain"><th colspan="5" scope="rowgroup">' + html(domain.title[1]) + ' · ' + domain.weight + '%</th></tr>' +
        report.filter(row => row.domain === index).map(row =>
          '<tr><th scope="row">' + html(row.label) + '</th>' +
          row.evidence.map(numbers => '<td>' + numbers.join(", ") + '</td>').join("") + '</tr>'
        ).join("") + '</tbody>'
      ).join("") + '</table></div></details>';
  }
  function study() {
    return '<details id="study"' + (studyOpen ? ' open' : '') + ' class="card"><summary>Knowledge review / Tổng hợp kiến thức</summary><p class="sub">Percentages show official exam weights. / Tỷ lệ phần trăm là trọng số trong đề thi chính thức.</p>' +
      data.domains.map((domain, i) => '<section class="topic"><h3>' + bi(domain.title) + ' <span class="pill">' + domain.weight + '%</span></h3>' +
        '<ul>' + data.notes[i].map(note => '<li class="review-row">' + bi(note) + '</li>').join("") + '</ul></section>').join("") + '</details>';
  }
  function openExam(index, reset = false) {
    active = data.exams[index];
    studyOpen = false;
    resultFilter = "all";
    resultDomain = "all";
    state = !reset && saved[active.id] || {
      index: 0, answers: {}, flags: {}, deadline: Date.now() + data.minutes * 60_000, submitted: null
    };
    saved[active.id] = state;
    persist();
    if (state.submitted) results();
    else if (Date.now() >= state.deadline) finish(true);
    else exam();
  }
  function captureStudy() { studyOpen = Boolean(document.getElementById("study")?.open); }
  function matchingInputs(question, chosen) {
    return '<p class="sub" id="choose">Drag an option onto a row or use its menu. / Kéo phương án vào hàng hoặc chọn từ menu.' +
      (question.reuse ? ' Options can be reused. / Có thể dùng lại phương án.' : '') + '</p>' +
      '<div class="match-options">' + question.options.map((option, index) =>
        '<span draggable="true" data-match-option="' + index + '">' + bi(option) + '</span>'
      ).join("") + '</div><div role="group" aria-describedby="choose">' + question.labels.map((label, row) =>
        '<label class="match-row" data-match-row="' + row + '">' + bi(label) +
        '<select data-match="' + row + '"><option value="">Select / Chọn</option>' +
        question.options.map((option, index) =>
          '<option value="' + index + '"' + (chosen[row] === index ? ' selected' : '') + '>' +
          html(option[0] === option[1] ? option[0] : option.join(" / ")) + '</option>'
        ).join("") + '</select></label>'
      ).join("") + '</div>';
  }
  function choiceInputs(question, selected) {
    const choose = question.correct.length;
    return '<p class="sub" id="choose">' + (choose === 1 ? 'Select one answer. / Chọn một đáp án.' : 'Select ' + choose + ' answers. / Chọn ' + choose + ' đáp án.') + '</p>' +
      '<div role="group" aria-describedby="choose">' + question.options.map((option, index) =>
        '<label class="option"><input name="option" data-choice="' + index + '" type="' + (choose === 1 ? 'radio' : 'checkbox') + '"' +
        (selected.includes(index) ? ' checked' : choose > 1 && selected.length >= choose ? ' disabled' : '') + '><b>' + letters[index] + '.</b><span>' + bi(option) + '</span></label>'
      ).join("") + '</div>';
  }
  function exam() {
    view = "exam";
    const question = active.questions[state.index];
    const selected = state.answers[question.id] || [];
    const panel = active.questions.map((item, index) => {
      const answered = isComplete(item);
      const flag = Boolean(state.flags[item.id]);
      const classes = 'num' + (answered ? ' done' : '') + (flag ? ' flagged' : '') + (index === state.index ? ' current' : '');
      return '<button class="' + classes + '" data-go="' + index + '" ' + (index === state.index ? 'aria-current="step" ' : '') +
        'aria-label="Question ' + (index + 1) + (answered ? ', answered' : ', incomplete') + (flag ? ', flagged' : '') + '">' + (index + 1) + '</button>';
    }).join("");
    app.innerHTML = '<div class="toolbar"><button class="btn" data-home>Exams / Danh sách đề</button><strong>' + html(active.title) + '</strong><span class="clock" id="clock" role="timer"></span><button class="btn primary" data-submit>Submit / Nộp bài</button></div>' +
      '<div class="layout"><section class="card" aria-labelledby="question-label"><h2 tabindex="-1" id="question-label">Question ' + (state.index + 1) + ' / ' + active.questions.length + '</h2>' +
      '<p class="question">' + bi(question.stem) + '</p>' +
      (question.kind === "match" ? matchingInputs(question, selected) : choiceInputs(question, selected)) +
      '<div class="actions"><button class="btn" data-go="' + (state.index - 1) + '"' + (state.index === 0 ? ' disabled' : '') + '>Previous / Trước</button>' +
      '<button class="btn" data-flag aria-pressed="' + Boolean(state.flags[question.id]) + '">' + (state.flags[question.id] ? 'Flagged / Đã đánh dấu' : 'Flag for review / Đánh dấu') + '</button>' +
      '<button class="btn primary" data-go="' + (state.index + 1) + '"' + (state.index === active.questions.length - 1 ? ' disabled' : '') + '>Next / Sau</button></div></section>' +
      '<aside class="card"><h2>Question navigator / Điều hướng</h2><p class="sub">' + completed() + ' / ' + active.questions.length + ' answered / đã trả lời</p><div class="numgrid">' + panel + '</div></aside></div>';
    tick();
  }
  function tick() {
    if (view !== "exam") return;
    const remaining = Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000));
    const clock = document.getElementById("clock");
    const parts = [Math.floor(remaining / 3600), Math.floor(remaining / 60) % 60, remaining % 60];
    clock.textContent = parts.map(value => String(value).padStart(2, "0")).join(":");
    clock.classList.toggle("urgent", remaining <= 300);
    if (!remaining) finish(true);
  }
  function completed() {
    return active.questions.filter(isComplete).length;
  }
  function isComplete(question) {
    const chosen = state.answers[question.id] || [];
    return chosen.length === question.correct.length && chosen.every(Number.isInteger);
  }
  function finish(expired) {
    if (state.submitted) return;
    if (confirm.open) confirm.close();
    captureStudy();
    state.submitted = Date.now();
    state.expired = expired;
    persist();
    results();
    window.scrollTo(0, 0);
  }
  function row(question) {
    const chosen = state.answers[question.id] || [];
    const correct = isComplete(question) && question.correct.every((key, index) =>
      question.kind === "match" ? chosen[index] === key : chosen.includes(key));
    return {question, chosen, correct, blank: !chosen.some(Number.isInteger)};
  }
  function answerReview(question, chosen) {
    if (question.kind === "match") {
      return '<ol>' + question.labels.map((label, index) =>
        '<li class="review-row">' + bi(label) +
        '<p><strong>Your match / Bạn ghép</strong> ' + (Number.isInteger(chosen[index]) ? bi(question.options[chosen[index]]) : '—') +
        '</p><p class="correct"><strong>Correct match / Ghép đúng</strong> ' + bi(question.options[question.correct[index]]) + '</p></li>'
      ).join("") + '</ol>';
    }
    return '<p><strong>Your answer / Bạn chọn</strong> ' + (chosen.map(i => letters[i]).join(", ") || '—') +
      ' · <strong>Answer / Đáp án</strong> ' + question.correct.map(i => letters[i]).join(", ") + '</p><ol type="A">' +
      question.options.map((option, index) => '<li class="review-row"><strong class="' + (question.correct.includes(index) ? 'correct' : '') + '">' + bi(option) + '</strong></li>').join("") + '</ol>';
  }
  function results() {
    view = "results";
    const rows = active.questions.map(row);
    const scored = rows.filter(({question}) => question.scored);
    const nCorrect = scored.filter(item => item.correct).length;
    const nBlank = scored.filter(item => item.blank).length;
    const metric = (value, label) => '<div class="metric"><strong>' + value + '</strong>' + label + '</div>';
    app.innerHTML = '<div class="toolbar"><button class="btn" data-home>Exams / Danh sách đề</button><strong>' + html(active.title) + '</strong><button class="btn" data-retake>Retake / Thi lại</button></div>' +
      '<section class="card results"><h1>Results / Kết quả</h1>' + (state.expired ? '<p>Time expired. Your exam was submitted. / Hết giờ. Bài thi đã được nộp.</p>' : '') +
      '<p>Score is based on the ' + scored.length + ' scored items. / Điểm dựa trên ' + scored.length + ' câu tính điểm.</p>' +
      '<div class="results-grid">' + metric((nCorrect / scored.length * 100).toFixed(1) + '%', 'Raw score / Tỷ lệ đúng') +
      metric(nCorrect + ' / ' + scored.length, 'Correct / Đúng') + metric(scored.length - nCorrect - nBlank, 'Incorrect / Sai') + metric(nBlank, 'Blank / Bỏ trống') + '</div>' +
      '<table class="stats"><thead><tr><th>Domain / Nhóm kiến thức</th><th>Correct / Đúng</th></tr></thead><tbody>' + data.domains.map((domain, index) => {
        const items = scored.filter(({question}) => question.domain === index);
        return '<tr><td>' + bi(domain.title) + '</td><td>' + items.filter(item => item.correct).length + ' / ' + items.length + '</td></tr>';
      }).join("") + '</tbody></table></section>' +
      '<div class="actions"><label>Review / Xem lại <select id="result-filter"><option value="all">All / Tất cả</option><option value="wrong">Needs review / Câu cần ôn</option><option value="flag">Flagged / Đã đánh dấu</option></select></label>' +
      '<label>Domain / Chủ đề <select id="result-domain"><option value="all">All / Tất cả</option>' + data.domains.map((domain, index) => '<option value="' + index + '">' + html(domain.title[0]) + '</option>').join("") + '</select></label></div>' +
      '<div id="review-list"></div>' + study();
    document.getElementById("result-filter").value = resultFilter;
    document.getElementById("result-domain").value = resultDomain;
    fillReview(rows);
  }
  function fillReview(rows = active.questions.map(row)) {
    const list = document.getElementById("review-list");
    list.innerHTML = rows.map((item, index) => ({...item, index})).filter(({question, correct}) =>
      (resultDomain === "all" || question.domain === Number(resultDomain)) &&
      (resultFilter === "all" || (resultFilter === "wrong" && !correct) || (resultFilter === "flag" && state.flags[question.id]))
    ).map(({question, chosen, correct, blank, index}) =>
      '<details class="card"><summary><span class="' + (correct ? 'correct' : 'wrong') + '">Question ' + (index + 1) + ' · ' + (correct ? 'Correct / Đúng' : blank ? 'Blank / Bỏ trống' : 'Incorrect / Sai') + '</span>' +
      (!question.scored ? ' · Unscored / Không tính điểm' : '') + '</summary>' +
      '<p class="question">' + bi(question.stem) + '</p>' + answerReview(question, chosen) +
      '<div class="review-explanation"><strong>Explanation / Giải thích</strong><p>' + bi(question.explanation) + '</p>' +
      '<a href="' + html(question.source || data.guide) + '" target="_blank" rel="noopener">ServiceNow reference / Tài liệu ServiceNow</a></div></details>').join("") ||
      '<p class="sub">No matching questions. / Không có câu phù hợp.</p>';
  }
  app.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    captureStudy();
    if (button.hasAttribute("data-home")) home();
    if (button.hasAttribute("data-open")) openExam(Number(button.dataset.open));
    if (button.hasAttribute("data-retake") && window.confirm("Start a new attempt? This replaces the saved attempt. / Bắt đầu lại và thay thế lần làm đã lưu?"))
      openExam(data.exams.indexOf(active), true);
    if (button.hasAttribute("data-submit")) {
      const remaining = active.questions.length - completed();
      document.getElementById("confirm-message").textContent = remaining
        ? remaining + " questions are incomplete. / " + remaining + " câu chưa trả lời đầy đủ."
        : "Your answers will be locked. / Các lựa chọn sẽ được chốt.";
      confirm.returnValue = '';
      confirm.showModal();
    }
    if (button.hasAttribute("data-go")) {
      state.index = Number(button.dataset.go);
      persist();
      exam();
      document.getElementById("question-label")?.focus();
    }
    if (button.hasAttribute("data-flag")) {
      const id = active.questions[state.index].id;
      state.flags[id] = !state.flags[id];
      persist();
      exam();
      app.querySelector("[data-flag]")?.focus();
    }
  });
  app.addEventListener("change", event => {
    const control = event.target;
    if (control.hasAttribute("data-match")) {
      setMatch(Number(control.dataset.match), control.value === "" ? null : Number(control.value));
    }
    if (control.hasAttribute("data-choice")) {
      captureStudy();
      const q = active.questions[state.index];
      const choice = Number(control.dataset.choice);
      const previous = state.answers[q.id] || [];
      state.answers[q.id] = q.correct.length === 1 ? [choice] : control.checked ? [...previous, choice] : previous.filter(i => i !== choice);
      persist();
      exam();
      app.querySelector('[data-choice="' + choice + '"]')?.focus();
    }
    if (control.id === "result-filter") { resultFilter = control.value; fillReview(); }
    if (control.id === "result-domain") { resultDomain = control.value; fillReview(); }
  });
  function setMatch(index, value) {
    const q = active.questions[state.index];
    const chosen = state.answers[q.id] || Array(q.labels.length).fill(null);
    if (value !== null && !q.reuse) {
      const previousRow = chosen.indexOf(value);
      if (previousRow !== -1) chosen[previousRow] = null;
    }
    chosen[index] = value;
    state.answers[q.id] = chosen;
    persist();
    exam();
    app.querySelector('[data-match="' + index + '"]')?.focus();
  }
  app.addEventListener("dragstart", event => {
    const option = event.target.closest("[data-match-option]");
    if (option) event.dataTransfer.setData("application/x-servicenow-match", option.dataset.matchOption);
  });
  app.addEventListener("dragover", event => {
    if (event.target.closest("[data-match-row]") && event.dataTransfer.types.includes("application/x-servicenow-match")) event.preventDefault();
  });
  app.addEventListener("drop", event => {
    const target = event.target.closest("[data-match-row]");
    const option = event.dataTransfer.getData("application/x-servicenow-match");
    if (!target || !/^\d+$/.test(option)) return;
    event.preventDefault();
    const q = active.questions[state.index];
    if (Number(option) < q.options.length) setMatch(Number(target.dataset.matchRow), Number(option));
  });
  app.addEventListener("toggle", event => {
    if (event.target.id === "study" && document.contains(event.target)) studyOpen = event.target.open;
  }, true);
  confirm.addEventListener("close", () => { if (confirm.returnValue === "submit" && view === "exam") finish(false); });
  setInterval(tick, 250);
  home();
}
