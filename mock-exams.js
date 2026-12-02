"use strict";

const examPlan = {
  CSA: [4, 6, 12, 12, 18, 8],
  CAD: [12, 12, 12, 12, 6, 6],
  "CIS-DF": [11, 14, 26, 15, 9]
};

function bilingual(text) {
  const [en, vi = en] = text.trim().split(" ~ ");
  return [en, vi];
}

function shuffled(items, key) {
  let seed = 2166136261;
  for (const char of key) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619) >>> 0;
  const ordered = [...items];
  for (let i = ordered.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const index = Math.floor(seed / 2 ** 32 * (i + 1));
    [ordered[i], ordered[index]] = [ordered[index], ordered[i]];
  }
  return ordered;
}

function readObjectives(rows) {
  return rows.trim().split("\n").filter(line => line.trim()).map((line, index) => {
    const [group, name, objective, behavior, check] = line.trim().split(" | ");
    if (!check) throw new Error("Incomplete exam objective: " + line);
    return {
      id: index,
      domain: parseInt(group, 10) - 1,
      group,
      name: bilingual(name),
      objective: bilingual(objective),
      behavior: bilingual(behavior),
      check: bilingual(check)
    };
  });
}

function readCoverage(code, cards) {
  return blueprintCoverage[code].trim().split("\n").map(line => {
    const [domainNumber, label, names] = line.trim().split(" | ");
    const domain = Number(domainNumber) - 1;
    const objectives = names.split(" + ").map(name => {
      const card = cards.find(item => item.name[0] === name && item.domain === domain);
      if (!card) throw new Error("Missing blueprint evidence for " + code + ": " + name);
      return card;
    });
    return { domain, label, objectives };
  });
}

function objectiveQuestion(target, peers, index, prefix, source, code) {
  const id = prefix + "-objective-" + target.id;
  const nearby = peers.filter(card => card !== target && card.group === target.group);
  const pool = peers.filter(card => card !== target && card.group !== target.group);
  const wrong = [...shuffled(nearby, id + "near"), ...shuffled(pool, id + "pool")].slice(0, 3);
  const [en, vi] = target.name;
  const [goal, goalVi] = target.objective;
  const inApp = code === "CAD";
  const pair = (card, fact) => card.name.map((name, language) => name + " — " + fact[language]);
  let stem;
  let choices;
  let answers = 1;
  let explanation = target.behavior;

  switch ((target.id + index) % 4) {
    case 0:
      stem = [goal + " Which feature best fits?", goalVi + " Tính năng nào phù hợp nhất?"];
      choices = [target, ...wrong].map(card => card.name);
      break;
    case 1:
      stem = inApp
        ? ["A developer uses " + en + " in an application. What behavior should their test expect?",
          "Lập trình viên dùng " + vi + " trong ứng dụng. Khi kiểm thử nên kỳ vọng hành vi nào?"]
        : ["An implementation uses " + en + ". What behavior should the team expect?",
          "Một phương án triển khai dùng " + vi + ". Nhóm nên kỳ vọng hành vi nào?"];
      choices = [target, ...wrong].map(card => card.behavior);
      break;
    case 2:
      stem = inApp
        ? ["The team is testing " + en + " before releasing its app. Which verification is most useful?",
          "Nhóm đang kiểm thử " + vi + " trước phát hành ứng dụng. Xác minh nào hữu ích nhất?"]
        : ["A reviewer needs evidence that " + en + " is configured correctly. What should the reviewer verify?",
          "Người rà soát cần bằng chứng rằng " + vi + " được cấu hình đúng. Nên kiểm tra gì?"];
      choices = [target, ...wrong].map(card => card.check);
      explanation = target.behavior.map((fact, language) => fact + " " + target.check[language]);
      break;
    case 3: {
      const [other, alternate, unrelated] = wrong;
      stem = ["Which TWO statements correctly describe " + en + " or " + other.name[0] + "?",
        "HAI phát biểu nào mô tả đúng " + vi + " hoặc " + other.name[1] + "?"];
      choices = [pair(target, target.behavior), pair(other, other.behavior),
        pair(target, alternate.behavior), pair(other, unrelated.behavior)];
      answers = 2;
      explanation = pair(target, target.behavior).map((fact, language) => fact + " " + pair(other, other.behavior)[language]);
      break;
    }
  }
  const order = shuffled(choices.map((text, position) => ({text, correct: position < answers})), id);
  return {
    id, domain: target.domain, objective: target.name[0], stem, source, explanation, scored: true,
    options: order.map(option => option.text),
    correct: order.flatMap((option, position) => option.correct ? [position] : [])
  };
}

function matchingQuestion(spec, prefix, number, source) {
  const [domain, stem, labels, choices, key, explanation] = spec;
  const id = prefix + "-match-" + number;
  const indexes = shuffled(choices.map((_, index) => index), id);
  return {
    id, domain: domain - 1, stem: bilingual(stem), kind: "match", source, scored: true,
    labels: labels.map(bilingual),
    options: indexes.map(index => bilingual(choices[index])),
    correct: key.map(index => indexes.indexOf(index)),
    reuse: new Set(key).size < key.length,
    explanation: bilingual(explanation)
  };
}

function fullExams(starter, { objectives, coverageObjectives, cases, sources, topicLinks, matchingSets = [] }) {
  const cards = readObjectives(objectives.trim() + "\n" + coverageObjectives.trim());
  const plan = examPlan[starter.code];
  const coverage = readCoverage(starter.code, cards);
  const writtenItems = [...starter.exams.flatMap(exam => exam.questions), ...form(starter.code, 5, cases).questions];
  const exams = Array.from({ length: 4 }, (_, index) => {
    const id = starter.code + "-full-" + (index + 1);
    const matching = (matchingSets[index] || []).map((spec, number) => matchingQuestion(spec, id, number, sources[spec[0] - 1]));
    const questions = plan.flatMap((count, domain) => {
      const source = sources[domain];
      const pairs = matching.filter(q => q.domain === domain);
      const group = cards.filter(card => card.domain === domain);
      const required = [...new Set(coverage.filter(row => row.domain === domain).flatMap(row => row.objectives))];
      const freeSlots = count - pairs.length - required.length;
      if (freeSlots < 0 || group.length < 4) {
        throw new Error("Invalid question counts for " + id + ", domain " + (domain + 1));
      }
      const written = writtenItems.filter((q, position) => q.domain === domain && position % 4 === index)
        .slice(0, freeSlots).map(q => ({...q, id: id + "-written-" + q.id, source}));
      const elective = shuffled(group.filter(card => !required.includes(card)), id + "-domain-" + domain)
        .slice(0, freeSlots - written.length);
      const generated = [...required, ...elective].map(card =>
        objectiveQuestion(card, group, index, id, topicLinks[card.name[0]] || topicLinks[card.group] || source, starter.code));
      if (written.length + pairs.length + generated.length !== count) {
        throw new Error("Insufficient questions for " + id + ", domain " + (domain + 1));
      }
      return [...written, ...pairs, ...generated];
    });
    return {
      id,
      title: "Mock Exam " + (index + 1) + " / Đề mô phỏng " + (index + 1),
      questions: shuffled(questions, id + "-questions")
    };
  });
  const coverageReport = coverage.map(({ domain, label, objectives }) => ({
    domain,
    label,
    evidence: exams.map(exam => objectives.map(card => {
      const position = exam.questions.findIndex(question => question.objective === card.name[0] && question.domain === domain);
      if (position === -1) throw new Error("Missing blueprint evidence in " + exam.id + ": " + card.name[0]);
      return position + 1;
    }).sort((a, b) => a - b))
  }));
  return { ...starter, release: "2026-12-full-v2", count: plan.reduce((sum, n) => sum + n), minutes: 90, exams, coverageReport };
}

const certificationPractice = [
  fullExams(starterPractice[0], {
    objectives: csaObjectives, coverageObjectives: csaCoverageObjectives, cases: csaCases, sources: csaSources,
    topicLinks: {
      "Shared platform data model": "https://www.servicenow.com/docs/r/servicenow-platform",
      "Platform workflow capabilities": "https://www.servicenow.com/docs/r/servicenow-platform",
      "ServiceNow instance environments": "https://www.servicenow.com/docs/r/platform-administration",
      "Form template and save actions": "https://www.servicenow.com/docs/r/platform-user-interface/t_EditingInForms.html",
      "Conditional reference qualifier on a form": "https://www.servicenow.com/docs/r/platform-administration/advanced-form-administration.html",
      "4b": "https://www.servicenow.com/docs/r/pt-BR/servicenow-platform/service-catalog/c_ServiceCatalogCategories.html",
      "5c": "https://www.servicenow.com/docs/r/pt-BR/application-development/manage-data.html",
      "5d": dfSources[1],
      "6a": "https://www.servicenow.com/docs/r/api-reference/business-rules-classic/c_BusinessRules.html",
      "6b": "https://www.servicenow.com/docs/r/application-development/system-update-sets/t_PreviewARemoteUpdateSet.html"
    }
  }),
  fullExams(starterPractice[1], {
    objectives: cadObjectives, coverageObjectives: cadCoverageObjectives, cases: cadCases, sources: cadSources,
    topicLinks: {
      "Generated and manual ACLs": "https://www.servicenow.com/docs/r/platform-administration/table-administration-and-data-management/t_CreateATable.html",
      "Form field placement versus table schema": "https://www.servicenow.com/docs/r/platform-administration/configure-form-layout.html",
      "Classic Workflow Editor on an upgraded instance": "https://www.servicenow.com/docs/r/build-workflows/legacy-workflow/t_CreateAWorkflow.html",
      "2b": "https://www.servicenow.com/docs/r/application-development/business-rules-and-script-includes.html",
      "2c": cadSources[0],
      "3a": "https://www.servicenow.com/docs/r/application-development/secure-data.html",
      "5a": "https://www.servicenow.com/docs/r/pt-BR/application-development/manage-data.html",
      "5b": "https://www.servicenow.com/docs/r/api-reference/server-api-reference/c_RESTMessageV2API.html",
      "6a": "https://www.servicenow.com/docs/r/application-development/delegated-development-and-deployment/configuring-delegated-development.html"
    }
  }),
  fullExams(starterPractice[2], {
    objectives: dfObjectives, coverageObjectives: dfCoverageObjectives, cases: dfCases, sources: dfSources, matchingSets: dfMatching,
    topicLinks: {
      "Data Manager policy design": cmdbDocs + "data-manager-create-policy-wrkspc.html",
      "1c": "https://www.servicenow.com/docs/r/pt-BR/servicenow-platform/configuration-management-database-cmdb/multisource-cmdb.html",
      "1a": cmdbDocs + "ci-class-manager-landing-page.html",
      "3e": cmdbDocs + "data-mgr-exp-cmdb-workspace.html",
      "3f": cmdbDocs + "cmdb-sa-df-settings.html",
      "4a": cmdbDocs + "cmdb-query-builder-landing-page.html",
      "4d": "https://www.servicenow.com/docs/r/zurich/servicenow-platform/configuration-management-database-cmdb/cmdb-data-foundations-dashboard.html",
      "5b": "https://www.servicenow.com/docs/r/servicenow-platform/common-service-data-model-csdm/csdm-term-definitions.html"
    }
  })
];
