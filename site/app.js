const pages = ["home", "careers", "assistant", "opportunities", "team"];

function showPage(name) {
  if (!pages.includes(name)) return;

  // Stop any current reading when the visitor changes page.
  window.ProApprenticeTTS?.stopReading("Reading stopped because you changed page.");

  document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === `page-${name}`));
  document.querySelectorAll("[data-page]").forEach(el => {
    if (el.classList.contains("nav-link")) el.classList.toggle("active", el.dataset.page === name);
  });
  document.getElementById("mainNav").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (name === "careers") initialiseCareerAssessment();
}
document.addEventListener("click", event => {
  const target = event.target.closest("[data-page]");
  if (target) { event.preventDefault(); showPage(target.dataset.page); }
});
document.getElementById("menuToggle").addEventListener("click", () => {
  document.getElementById("mainNav").classList.toggle("open");
});

async function loadContent() {
  const careerGrid = document.getElementById("careerGrid");
  if (!careerGrid) return;

  try {
    const careerRes = await fetch("/api/careers");
    if (!careerRes.ok) throw new Error("API unavailable");

    const careers = await careerRes.json();
    careerGrid.innerHTML = careers.map(c => `
      <article class="career-card">
        <span class="category">${escapeHtml(c.category)}</span>
        <h3>${escapeHtml(c.title)}</h3>
        <p>${escapeHtml(c.description)}</p>
        <b class="muted">Useful skills</b>
        <ul>${c.skills.map(skill => `<li>${escapeHtml(skill)}</li>`).join("")}</ul>
        <button class="text-link" data-page="assistant" data-career="${escapeHtml(c.title)}">Ask about this role →</button>
      </article>
    `).join("");
  } catch {
    careerGrid.innerHTML = `
      <p class="muted">Career information is temporarily unavailable. Please refresh the page.</p>
    `;
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function escapeAttr(value) { return escapeHtml(value); }


/* ========================================
   EXPLORE CAREERS — 10 QUESTION ASSESSMENT
======================================== */

const careerQuestions = [
  {
    question: "Which area of technology interests you most?",
    options: [
      "Artificial intelligence and machine learning.",
      "Cybersecurity and online safety.",
      "Software and application development.",
      "Not sure."
    ]
  },
  {
    question: "Which of these activities would you find most interesting?",
    options: [
      "Creating websites, apps or computer programmes.",
      "Protecting computers and organisations from online threats.",
      "Analysing information to identify patterns and trends.",
      "Not sure."
    ]
  },
  {
    question: "How would you prefer to work with technology?",
    options: [
      "Working independently on technical challenges.",
      "Working with a team to develop new products.",
      "Helping customers or colleagues with technical issues.",
      "Not sure."
    ]
  },
  {
    question: "Which type of challenge sounds most appealing?",
    options: [
      "A logical or mathematical problem.",
      "A practical problem involving computers or equipment.",
      "A creative problem involving design and user experience.",
      "Not sure."
    ]
  },
  {
    question: "What would motivate you most in a technology career?",
    options: [
      "Creating new technology and developing innovative products.",
      "Protecting people and organisations from digital threats.",
      "Using information and technology to solve real-world problems.",
      "Not sure."
    ]
  },
  {
    question: "A friend's laptop won't connect to the Wi-Fi. What's your first instinct?",
    options: [
      "Check the settings, restart the router and work through it step by step.",
      "Wonder whether something suspicious is happening on the network.",
      "Look up how many other people are reporting the same problem.",
      "Not sure."
    ]
  },
  {
    question: "How comfortable are you explaining tech to people who aren't techy?",
    options: [
      "Very. I enjoy helping people understand things.",
      "Comfortable, especially if I can use charts or numbers.",
      "I'd enjoy presenting ideas and persuading people.",
      "I'd rather focus on the technical work itself."
    ]
  },
  {
    question: "When you're learning something new, you prefer to…",
    options: [
      "Get hands-on and take things apart to see how they work.",
      "Build something small and keep improving it.",
      "Find out how it could go wrong or be misused.",
      "Not sure."
    ]
  },
  {
    question: "How do you handle pressure?",
    options: [
      "I stay calm when something urgent breaks and needs fixing fast.",
      "I like to investigate carefully, even when time is tight.",
      "I work best with clear deadlines I can plan around."
    ]
  },
  {
    question: "How do you feel about spreadsheets?",
    options: [
      "I love them: formulas, sorting and charts.",
      "They're useful for planning budgets or projects.",
      "I'd rather write a program to do the job.",
      "Not sure / I haven't used them much."
    ]
  }
];

let careerAssessmentStarted = false;
let careerAssessmentComplete = false;
let careerCurrentQuestion = 0;
let careerAnswers = Array(careerQuestions.length).fill(null);
let careerReport = null;
let careerGenerating = false;
let careerError = "";

function renderCareerAssessment() {
  const root = document.getElementById("careerAssessment");
  if (!root) return;

  if (!careerAssessmentStarted) {
    root.innerHTML = `
      <div class="assessment-intro">
        <span class="assessment-kicker">CAREER DISCOVERY</span>
        <h2>Find a direction that feels right for you.</h2>
        <p>There are many ways to build a career in technology. This short assessment is designed to help you explore the areas that may suit your interests.</p>
        <ul class="assessment-intro-points">
          <li>10 questions about your preferences</li>
          <li>No technical knowledge required</li>
          <li>Personalised career suggestions from Pathfinder</li>
        </ul>
        <button class="btn btn-primary" type="button" data-assessment-action="start">Start assessment <span aria-hidden="true">→</span></button>
        <p class="assessment-footnote">There are no right or wrong answers. Choose what feels most like you.</p>
      </div>
    `;
    return;
  }


  if (careerAssessmentComplete) {
    if (careerReport) {
      renderCareerResults();
      return;
    }

    const summary = careerQuestions.map((question, index) => `
      <li>
        <span class="assessment-review-question">${escapeHtml(question.question)}</span>
        <span class="assessment-review-answer">${escapeHtml(question.options[careerAnswers[index]])}</span>
      </li>
    `).join("");

    root.innerHTML = `
      <div class="assessment-complete">
        <span class="assessment-kicker">ASSESSMENT COMPLETE</span>
        <h2>Your responses are ready.</h2>
        <p>Review your choices below. When you're ready, Pathfinder will analyse your answers and prepare your personalised career recommendations.</p>
        ${careerError ? `<p class="assessment-error" role="alert">${escapeHtml(careerError)}</p>` : ""}
        <ol class="assessment-review-list">${summary}</ol>
        <div class="assessment-actions">
          <button class="btn btn-secondary" type="button" data-assessment-action="review">Review answers</button>
          <button class="btn btn-secondary" type="button" data-assessment-action="restart">Start again</button>
          <button class="btn btn-primary" type="button" data-assessment-action="generate">Get my recommendations →</button>
        </div>
      </div>
    `;
    return;
  }

  const question = careerQuestions[careerCurrentQuestion];
  const selected = careerAnswers[careerCurrentQuestion];
  const progress = ((careerCurrentQuestion + 1) / careerQuestions.length) * 100;

  const options = question.options.map((option, index) => `
    <button
      class="assessment-option${selected === index ? " is-selected" : ""}"
      type="button"
      data-assessment-option="${index}"
      aria-pressed="${selected === index ? "true" : "false"}"
    >
      <span class="assessment-option-letter">${String.fromCharCode(65 + index)}</span>
      <span class="assessment-option-text">${escapeHtml(option)}</span>
      <span class="assessment-option-check" aria-hidden="true">${selected === index ? "✓" : ""}</span>
    </button>
  `).join("");

  root.innerHTML = `
    <div class="assessment-question">
      <div class="assessment-progress-heading">
        <span>QUESTION ${careerCurrentQuestion + 1} OF ${careerQuestions.length}</span>
        <span>${Math.round(progress)}% COMPLETE</span>
      </div>
      <div class="assessment-progress-track" role="progressbar"
           aria-label="Assessment progress"
           aria-valuemin="0"
           aria-valuemax="10"
           aria-valuenow="${careerCurrentQuestion + 1}">
        <div class="assessment-progress-fill" style="width:${progress}%"></div>
      </div>

      <h2>${escapeHtml(question.question)}</h2>
      <p class="assessment-instruction">Choose the answer that sounds most like you.</p>

      <div class="assessment-options">${options}</div>

      <div class="assessment-navigation">
        <button class="btn btn-secondary" type="button"
          data-assessment-action="previous"
          ${careerCurrentQuestion === 0 ? "disabled" : ""}>
          ← Previous
        </button>
        <button class="btn btn-primary" type="button"
          data-assessment-action="next"
          ${selected === null ? "disabled" : ""}>
          ${careerCurrentQuestion === careerQuestions.length - 1 ? "Finish assessment" : "Continue →"}
        </button>
      </div>
    </div>
  `;
}


function renderCareerResults() {
  const root = document.getElementById("careerAssessment");
  if (!root || !careerReport || !careerReport.report) return;

  const report = careerReport.report;
  const primary = report.primary_match || {};
  const alternatives = Array.isArray(report.alternative_matches)
    ? report.alternative_matches
    : [];
  const why = Array.isArray(primary.why_it_may_suit_you)
    ? primary.why_it_may_suit_you
    : [];
  const skills = Array.isArray(primary.skills_to_explore)
    ? primary.skills_to_explore
    : [];
  const strengths = Array.isArray(report.strengths_to_build)
    ? report.strengths_to_build
    : [];
  const steps = Array.isArray(report.next_steps)
    ? report.next_steps
    : [];

  const listItems = items => items
    .map(item => `<li>${escapeHtml(item)}</li>`)
    .join("");

  const alternativeCards = alternatives.map(item => `
    <article class="career-result-alternative">
      <span class="assessment-kicker">${escapeHtml(item.career_family || "Alternative career")}</span>
      <h3>${escapeHtml(item.career_title || "Career to explore")}</h3>
      <p>${escapeHtml(item.why_explore_it || "")}</p>
    </article>
  `).join("");

  root.innerHTML = `
    <div class="career-results">
      <div class="career-results-heading">
        <span class="assessment-kicker">YOUR PATHFINDER CAREER REPORT</span>
        <h2>${escapeHtml(report.headline || "Your career recommendations")}</h2>
        <p>${escapeHtml(report.summary || "")}</p>
      </div>

      <section class="career-result-primary">
        <span class="assessment-kicker">YOUR STRONGEST MATCH</span>
        <h2>${escapeHtml(primary.career_title || "Career recommendation")}</h2>
        <span class="career-result-family">${escapeHtml(primary.career_family || "")}</span>
        <p>${escapeHtml(primary.overview || "")}</p>

        <h3>Why this may suit you</h3>
        <ul>${listItems(why)}</ul>

        <h3>Skills to explore</h3>
        <ul>${listItems(skills)}</ul>

        <h3>A project to get started</h3>
        <p>${escapeHtml(primary.starter_project || "")}</p>
      </section>

      <section class="career-result-section">
        <span class="assessment-kicker">OTHER POSSIBLE DIRECTIONS</span>
        <h2>Careers worth exploring</h2>
        <div class="career-result-alternatives">${alternativeCards}</div>
      </section>

      <section class="career-result-section">
        <h2>Strengths to develop</h2>
        <ul>${listItems(strengths)}</ul>
      </section>

      <section class="career-result-section">
        <h2>Your next steps</h2>
        <ol>${listItems(steps)}</ol>
      </section>

      <p class="career-result-guidance">${escapeHtml(report.guidance_note || "These recommendations are starting points for exploration, not a measure of your ability or a guarantee of career suitability.")}</p>

      <div class="assessment-actions">
        <button class="btn btn-secondary" type="button" data-assessment-action="review">Review answers</button>
        <button class="btn btn-primary" type="button" data-assessment-action="restart">Retake assessment</button>
      </div>
    </div>
  `;
}

async function generateCareerReport() {
  const root = document.getElementById("careerAssessment");
  if (!root || careerGenerating || careerAnswers.some(answer => answer === null)) {
    return;
  }

  careerGenerating = true;
  careerError = "";

  root.innerHTML = `
    <div class="assessment-generating" role="status" aria-live="polite">
      <span class="assessment-kicker">PATHFINDER CAREER ANALYSIS</span>
      <h2>Reviewing your answers…</h2>
      <p>Pathfinder is comparing your interests, working preferences and problem-solving choices to identify careers worth exploring.</p>
      <div class="assessment-generating-track">
        <div></div>
      </div>
      <p class="assessment-footnote">Your report is generated locally using ProApprentice's Qwen AI model. This may take a little while.</p>
    </div>
  `;

  try {
    const response = await fetch("/api/ai/careers-assessment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers: careerAnswers })
    });

    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error("Pathfinder returned an unreadable response. Please try again.");
    }

    if (!response.ok) {
      throw new Error(data.error || "Pathfinder couldn't generate your career report.");
    }

    if (
      !data.report ||
      typeof data.report.primary_match?.career_title !== "string"
    ) {
      throw new Error("The career report was incomplete. Please try again.");
    }

    careerReport = data;
    renderCareerResults();
  } catch (error) {
    careerError = error.message || "Something went wrong. Please try again.";
    renderCareerAssessment();
  } finally {
    careerGenerating = false;
  }
}


function initialiseCareerAssessment() {
  const root = document.getElementById("careerAssessment");
  if (!root || root.dataset.initialised === "true") return;

  root.dataset.initialised = "true";

  root.addEventListener("click", event => {
    const option = event.target.closest("[data-assessment-option]");
    if (option) {
      careerAnswers[careerCurrentQuestion] = Number(option.dataset.assessmentOption);
      renderCareerAssessment();
      return;
    }

    const actionButton = event.target.closest("[data-assessment-action]");
    if (!actionButton || actionButton.disabled) return;

    switch (actionButton.dataset.assessmentAction) {
      case "start":
        careerAssessmentStarted = true;
        careerAssessmentComplete = false;
        careerCurrentQuestion = 0;
        break;

      case "previous":
        if (careerCurrentQuestion > 0) careerCurrentQuestion--;
        break;

      case "next":
        if (careerAnswers[careerCurrentQuestion] === null) return;
        if (careerCurrentQuestion < careerQuestions.length - 1) {
          careerCurrentQuestion++;
        } else {
          careerAssessmentComplete = true;
        }
        break;

      case "review":
        careerAssessmentComplete = false;
        careerCurrentQuestion = 0;
        break;

      case "generate":
        generateCareerReport();
        return;

      case "restart":
        careerAssessmentStarted = false;
        careerAssessmentComplete = false;
        careerCurrentQuestion = 0;
        careerAnswers = Array(careerQuestions.length).fill(null);
        careerReport = null;
        careerError = "";
        break;
    }

    renderCareerAssessment();
  });

  renderCareerAssessment();
}



const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");
const chatMode = document.getElementById("chatMode");
const chatConnectionStatus = document.getElementById("chatConnectionStatus");
const chatSubmitButton = chatForm?.querySelector('button[type="submit"]');

const conversationHistory = [];
let chatBusy = false;

function setAssistantStatus(status, mode) {
  if (chatConnectionStatus) chatConnectionStatus.textContent = status;
  if (chatMode) chatMode.textContent = mode;
}


function addMessage(text, type) {
  const node = document.createElement("div");
  node.className = `message ${type === "user" ? "user-message" : "bot-message"}`;
  node.textContent = text;
  chatMessages.appendChild(node);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Render inline Markdown using DOM elements and text nodes.
// Model-generated HTML is always treated as text, never executed.
function appendInlineMarkdown(parent, text) {
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|`([^`]+)`|\*\*(.+?)\*\*|__(.+?)__|~~(.+?)~~|\*([^*\n]+)\*/g;

  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parent.appendChild(
        document.createTextNode(text.slice(lastIndex, match.index))
      );
    }

    let element;

    if (match[1] !== undefined) {
      element = document.createElement("a");
      element.textContent = match[1];
      element.href = match[2];
      element.target = "_blank";
      element.rel = "noopener noreferrer";
    } else if (match[3] !== undefined) {
      element = document.createElement("code");
      element.textContent = match[3];
    } else if (match[4] !== undefined || match[5] !== undefined) {
      element = document.createElement("strong");
      element.textContent = match[4] ?? match[5];
    } else if (match[6] !== undefined) {
      element = document.createElement("del");
      element.textContent = match[6];
    } else {
      element = document.createElement("em");
      element.textContent = match[7];
    }

    parent.appendChild(element);
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parent.appendChild(document.createTextNode(text.slice(lastIndex)));
  }
}

function renderMarkdown(container, markdown) {
  container.replaceChildren();
  container.classList.add("markdown-content");

  const lines = String(markdown).replace(/\r\n?/g, "\n").split("\n");
  let i = 0;

  const headingPattern = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/;
  const unorderedPattern = /^\s*[-*+]\s+(.+)$/;
  const orderedPattern = /^\s*\d+[.)]\s+(.+)$/;
  const quotePattern = /^\s*>\s?(.*)$/;
  const horizontalPattern = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;

  function isBlockStart(line) {
    return (
      /^\s*```/.test(line) ||
      headingPattern.test(line) ||
      unorderedPattern.test(line) ||
      orderedPattern.test(line) ||
      quotePattern.test(line) ||
      horizontalPattern.test(line)
    );
  }

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced code blocks.
    const fence = line.match(/^\s*```([\w.+-]*)\s*$/);
    if (fence) {
      const language = fence[1];
      const codeLines = [];
      i++;

      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }

      if (i < lines.length) i++;

      const pre = document.createElement("pre");
      const code = document.createElement("code");
      if (language) code.className = `language-${language}`;
      code.textContent = codeLines.join("\n");
      pre.appendChild(code);
      container.appendChild(pre);
      continue;
    }

    // Headings, including closing hashes such as ### Heading ###.
    const heading = line.match(headingPattern);
    if (heading) {
      const level = Math.min(6, heading[1].length + 1);
      const element = document.createElement(`h${level}`);
      appendInlineMarkdown(element, heading[2].trim());
      container.appendChild(element);
      i++;
      continue;
    }

    if (horizontalPattern.test(line)) {
      container.appendChild(document.createElement("hr"));
      i++;
      continue;
    }

    // Blockquotes.
    if (quotePattern.test(line)) {
      const quoteLines = [];

      while (i < lines.length) {
        const match = lines[i].match(quotePattern);
        if (!match) break;
        quoteLines.push(match[1]);
        i++;
      }

      const quote = document.createElement("blockquote");
      const paragraph = document.createElement("p");
      appendInlineMarkdown(paragraph, quoteLines.join(" "));
      quote.appendChild(paragraph);
      container.appendChild(quote);
      continue;
    }

    // Ordered and unordered lists.
    const firstUnordered = line.match(unorderedPattern);
    const firstOrdered = line.match(orderedPattern);

    if (firstUnordered || firstOrdered) {
      const ordered = Boolean(firstOrdered);
      const list = document.createElement(ordered ? "ol" : "ul");

      while (i < lines.length) {
        const match = lines[i].match(
          ordered ? orderedPattern : unorderedPattern
        );
        if (!match) break;

        const item = document.createElement("li");
        appendInlineMarkdown(item, match[1]);
        list.appendChild(item);
        i++;
      }

      container.appendChild(list);
      continue;
    }

    // Ordinary paragraphs. Join soft-wrapped Markdown lines naturally.
    const paragraphLines = [line];
    i++;

    while (
      i < lines.length &&
      lines[i].trim() &&
      !isBlockStart(lines[i])
    ) {
      paragraphLines.push(lines[i]);
      i++;
    }

    const paragraph = document.createElement("p");
    appendInlineMarkdown(paragraph, paragraphLines.join(" "));
    container.appendChild(paragraph);
  }
}


async function sendMessage(text) {
  const clean = String(text || "").trim();
  if (!clean || chatBusy || !chatMessages) return;

  chatBusy = true;
  if (chatSubmitButton) chatSubmitButton.disabled = true;

  addMessage(clean, "user");
  if (chatInput) chatInput.value = "";

  const waiting = document.createElement("div");
  waiting.className = "message bot-message";
  waiting.textContent = "Pathfinder is thinking…";
  chatMessages.appendChild(waiting);
  chatMessages.scrollTop = chatMessages.scrollHeight;

  conversationHistory.push({ role: "user", content: clean });

  // Keep the conversation within the backend's 10-message limit.
  while (conversationHistory.length > 10) {
    conversationHistory.splice(0, 2);
  }

  setAssistantStatus("Connecting to Pathfinder…", "Thinking…");

  try {
    const response = await fetch("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: conversationHistory })
    });

    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error("Pathfinder received an invalid response. Please try again.");
    }

    if (!response.ok) {
      throw new Error(data.error || "Pathfinder couldn't respond. Please try again.");
    }

    if (typeof data.reply !== "string" || !data.reply.trim()) {
      throw new Error("Pathfinder returned an empty response. Please try again.");
    }

    renderMarkdown(waiting, data.reply);
    conversationHistory.push({ role: "assistant", content: data.reply });
    setAssistantStatus("Connected to Pathfinder", "AI-powered");
  } catch (error) {
    // Remove the unanswered user message so the next request stays in order.
    if (conversationHistory.at(-1)?.role === "user") {
      conversationHistory.pop();
    }

    waiting.textContent = error.message || "I couldn't connect just now. Please try again.";
    setAssistantStatus("Connection problem", "Unavailable");
  } finally {
    chatBusy = false;
    if (chatSubmitButton) chatSubmitButton.disabled = false;
    chatMessages.scrollTop = chatMessages.scrollHeight;
    chatInput?.focus();
  }
}

if (chatForm) {
  chatForm.addEventListener("submit", event => {
    event.preventDefault();
    sendMessage(chatInput?.value);
  });
}

// Wire the three suggested prompts to the same chat function.
document.addEventListener("click", event => {
  const promptButton = event.target.closest("[data-prompt]");
  if (!promptButton) return;

  event.preventDefault();
  sendMessage(promptButton.dataset.prompt);
});

/* ========================================
   PROAPPRENTICE — PAGE EFFECTS
   Initial reveal + liquid-glass sliding navigation
======================================== */

(() => {
  function installLiquidNavigationStyles() {
    if (document.getElementById("proapprentice-liquid-nav-styles")) return;

    const style = document.createElement("style");
    style.id = "proapprentice-liquid-nav-styles";
    style.textContent = `
      .site-header nav {
        position: relative;
        isolation: isolate;
      }
      .site-header nav::before {
        position: absolute;
        z-index: 0;
        top: var(--indicator-y, 0px);
        left: var(--indicator-x, 0px);
        width: var(--indicator-width, 0px);
        height: var(--indicator-height, 0px);
        box-sizing: border-box;
        border: 1px solid rgba(220, 175, 255, .48);
        border-radius: 11px;
        background: linear-gradient(135deg, rgba(255,255,255,.17), rgba(161,0,255,.13));
        -webkit-backdrop-filter: blur(16px) saturate(155%);
        backdrop-filter: blur(16px) saturate(155%);
        box-shadow: inset 0 1px 0 rgba(255,255,255,.22), 0 5px 22px rgba(161,0,255,.16);
        content: "";
        opacity: 0;
        pointer-events: none;
        transition: left 360ms cubic-bezier(.16,1,.3,1),
                    top 360ms cubic-bezier(.16,1,.3,1),
                    width 360ms cubic-bezier(.16,1,.3,1),
                    height 360ms cubic-bezier(.16,1,.3,1),
                    opacity 180ms ease;
      }
      .site-header nav.has-indicator::before { opacity: 1; }
      .site-header nav .nav-link { position: relative; z-index: 1; }
      @media (prefers-reduced-motion: reduce) {
        .site-header nav::before { transition: none !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function initialisePageEffects() {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!reducedMotion) {
      document.body.classList.add("page-load-intro");
      window.setTimeout(() => document.body.classList.remove("page-load-intro"), 3200);
    }

    const nav = document.querySelector(".site-header nav");
    if (!nav) return;

    installLiquidNavigationStyles();

    const links = Array.from(nav.querySelectorAll(".nav-link"));
    if (!links.length) return;

    const getActiveLink = () => nav.querySelector(".nav-link.active") || links[0];

    function moveIndicator(link) {
      if (!link || !nav.isConnected || nav.getClientRects().length === 0) return;
      const navRect = nav.getBoundingClientRect();
      const linkRect = link.getBoundingClientRect();
      if (!linkRect.width || !linkRect.height) return;

      nav.style.setProperty("--indicator-x", `${linkRect.left - navRect.left}px`);
      nav.style.setProperty("--indicator-y", `${linkRect.top - navRect.top}px`);
      nav.style.setProperty("--indicator-width", `${linkRect.width}px`);
      nav.style.setProperty("--indicator-height", `${linkRect.height}px`);
      nav.classList.add("has-indicator");
    }

    function moveToActive() {
      requestAnimationFrame(() => moveIndicator(getActiveLink()));
    }

    links.forEach(link => {
      link.addEventListener("pointerenter", () => moveIndicator(link));
      link.addEventListener("focus", () => moveIndicator(link));
      link.addEventListener("click", moveToActive);
    });

    nav.addEventListener("pointerleave", moveToActive);
    nav.addEventListener("scroll", moveToActive, { passive: true });
    window.addEventListener("resize", moveToActive, { passive: true });
    window.addEventListener("orientationchange", moveToActive, { passive: true });

    const observer = new MutationObserver(moveToActive);
    observer.observe(nav, {
      attributes: true,
      attributeFilter: ["class"],
      subtree: true
    });

    if ("ResizeObserver" in window) {
      const resizeObserver = new ResizeObserver(moveToActive);
      resizeObserver.observe(nav);
      links.forEach(link => resizeObserver.observe(link));
    }

    // Recalculate after page switching and after the mobile navigation opens.
    document.addEventListener("click", event => {
      if (event.target.closest("[data-page]")) moveToActive();
      if (event.target.closest("#menuToggle")) {
        window.setTimeout(moveToActive, 80);
      }
    });

    moveToActive();
    window.setTimeout(moveToActive, 100);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialisePageEffects, { once: true });
  } else {
    initialisePageEffects();
  }
})();


/* ========================================
   FIRST LOAD INTRO ANIMATION
======================================== */

function initialisePageIntro() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
  }

  document.body.classList.add("page-load-intro");

  // Remove the intro class after the animations finish.
  // This ensures tab switching doesn't replay the entrance effect.
  window.setTimeout(() => {
      document.body.classList.remove("page-load-intro");
  }, 3500);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialisePageIntro, {
      once: true
  });
} else {
  initialisePageIntro();
}


/* ========================================
   MISSION SECTION — SCROLL REVEAL
======================================== */

function initialiseMissionReveal() {
  const elements = document.querySelectorAll(
      ".mission-section [data-reveal]"
  );

  if (!elements.length) return;

  // Avoid hiding content for reduced-motion users.
  if (window.matchMedia(
      "(prefers-reduced-motion: reduce)"
  ).matches) {
      return;
  }

  if (!("IntersectionObserver" in window)) {
      return;
  }

  document.body.classList.add("reveal-ready");

  const observer = new IntersectionObserver(
      (entries, currentObserver) => {
          entries.forEach(entry => {
              if (entry.isIntersecting) {
                  entry.target.classList.add("is-visible");

                  // Run the animation only once.
                  currentObserver.unobserve(entry.target);
              }
          });
      },
      {
          threshold: 0.2,
          rootMargin: "0px 0px -50px 0px"
      }  // need to redo animation, phase in 
  );

  elements.forEach(element => {
      observer.observe(element);
  });
}

if (document.readyState === "loading") {
  document.addEventListener(
      "DOMContentLoaded",
      initialiseMissionReveal,
      { once: true }
  );
} else {
  initialiseMissionReveal();
}

// Hover interaction for the three spinning orbital rings
document.querySelectorAll(".hero-orbit").forEach((ring) => {
  let burstTimer;

  ring.addEventListener("pointerenter", (event) => {
      // Only trigger for mouse or pen interaction
      if (event.pointerType === "touch") return;

      clearTimeout(burstTimer);

      // Restart the effect
      ring.classList.remove("is-hover-burst");
      void ring.offsetWidth;
      ring.classList.add("is-hover-burst");

      // Restore normal rotation after 0.5 seconds
      burstTimer = setTimeout(() => {
          ring.classList.remove("is-hover-burst");
      }, 500);
  });
});


// =========================================
// INTERACTIVE TEAM PROFILES
// =========================================

(() => {
  const teamDialog = document.getElementById("teamDialog");
  const dialogName = document.getElementById("teamDialogName");
  const dialogStatement = document.getElementById("teamDialogStatement");
  const dialogPhoto = document.getElementById("teamDialogPhoto");
  const dialogPhotoFrame = document.getElementById("teamDialogPhotoFrame");
  const dialogInitial = document.getElementById("teamDialogInitial");
  const closeButton = document.getElementById("teamDialogClose");

  if (
    !teamDialog ||
    !dialogName ||
    !dialogStatement ||
    !dialogPhoto ||
    !dialogPhotoFrame ||
    !dialogInitial ||
    !closeButton
  ) return;

  const teamStatements = {
  mariam: {
    name: "Mariam",
    image: "mariam.jpg",
    statement: `Hello! My name is Mariam. I'm 18 and currently on a gap year after completing my A Levels in June 2026. I'm applying for apprenticeships and hoping to secure an offer for September 2027.

I have experience tutoring and have been fortunate to take part in work experience and insight days throughout Year 13 and my gap year. I'm passionate about helping others gain valuable insight and feel prepared for their apprenticeship applications. I've attended insight days at GHO Capital and Bloomberg, as well as completing work experience at RBC.

I enjoy learning new things, and my hobbies include henna and drawing. I love helping others and have gained plenty of practice with psychometric tests and online assessments. I'm currently studying for an AEA in Maths and hope to improve my language skills and travel!`
  },

  yusra: {
    name: "Yusra",
    image: "yusra.jpg",
    statement: `Hi, I'm Yusra! I'm currently on a gap year and hoping to pursue an apprenticeship in technology. I'd describe myself as determined, observant and expressive. I enjoy exploring new ideas, meeting new people and challenging myself.

During my time as a Junior Software Apprentice at YouView, I gained insight into software development and what it's like to work within a technical team. Through my education and work experience, I've developed my problem-solving, communication and teamwork skills while continuing to build my technical knowledge.

Outside of technology, I enjoy gaming, reading manga and exploring psychology. I'm particularly drawn to stories with complex characters and deeper meanings, as I love questioning things and exploring different perspectives.`
  },

  ismail: {
    name: "Ismail",
    image: "ismail.jpeg",
    statement: `Greetings! I'm Ismail, a gap year student aspiring to become an apprentice in the tech sector. I'm curious, determined and confident. I love socialising, working on group projects and learning something new every day.

I've built a rocket/satellite for the ESA, where I learned about project management, collaboration and applying code to hardware. I also completed an internship at the House of Lords, where I learned about cybersecurity within the UK Government. I've built my own database encryption system using government-level encryption developed by the NSA.

I also run a data centre in my bedroom! I self-host my own AI, which automates many things on my server, including cloud storage and monitoring systems. It also helps me organise my day-to-day life through email management, calendar scheduling and booking reservations.

One hobby I take pride in is trains. I know most of the rolling stock currently running in the UK and have memorised the entire Tube map. Test me if you can!`
  }
};

  // Put the accessibility gear inside the native dialog's top layer.
  // A high z-index alone cannot lift an element above a modal dialog.
  teamDialog.addEventListener("close", () => {
    window.ProApprenticeTTS?.restoreWidget();
  });

  // Open the selected person's profile.
  document.querySelectorAll(".team-card-trigger").forEach(card => {
    card.addEventListener("click", () => {
      const member = teamStatements[card.dataset.teamMember];
      if (!member) return;

      dialogName.textContent = member.name;
      dialogStatement.textContent = member.statement;
      dialogInitial.textContent = member.name.charAt(0).toUpperCase();

      // Reset the previous image state.
      dialogPhotoFrame.classList.remove("has-image");
      dialogPhoto.removeAttribute("src");

      dialogPhoto.onload = () => {
        dialogPhotoFrame.classList.add("has-image");
      };

      dialogPhoto.onerror = () => {
        dialogPhotoFrame.classList.remove("has-image");
      };

      dialogPhoto.src = member.image;
      dialogPhoto.alt = `${member.name}'s photograph`;

      // Mount the gear in the dialog before opening it, so it is part
      // of the browser's top layer and remains clickable above the profile.
      window.ProApprenticeTTS?.mountWidgetInDialog(teamDialog);

      if (!teamDialog.open) {
        teamDialog.showModal();
      }
    });
  });

  closeButton.addEventListener("click", () => {
    if (teamDialog.open) teamDialog.close();
  });

  // Close when clicking the backdrop area inside the dialog box.
  teamDialog.addEventListener("click", event => {
    if (event.target === teamDialog) {
      teamDialog.close();
    }
  });
})();

// Load profile images when available.
// If an image is missing, the person's initial remains visible.
document.querySelectorAll(".team-photo img").forEach((image) => {
  const showImage = () => {
      image.parentElement.classList.add("has-image");
  };

  image.addEventListener("load", showImage, { once: true });

  image.addEventListener("error", () => {
      image.remove();
  }, { once: true });

  if (image.complete && image.naturalWidth > 0) {
      showImage();
  }
});


// ================================================
// PROAPPRENTICE - OPPORTUNITIES
// Static demo data transcribed from supplied image
// ================================================

(() => {
  const opportunities = [
      {
          company: "Capgemini",
          role: "Work Experience",
          opens: "2026-11-24",
          closes: "2026-12-08",
          tags: ["CV", "WA"]
      },
      {
          company: "MBDA",
          role: "Software Work Experience Bristol - 2027",
          opens: "2026-11-16",
          closes: "2026-12-16",
          tags: ["CV"]
      },
      {
          company: "IntoUniversity",
          role: "Big City Bright Future",
          opens: "",
          closes: "",
          tags: []
      },
      {
          company: "Accenture",
          role: "Unlocking Potential: Social Impact Week 2027",
          opens: "2026-11-02",
          closes: "2026-11-30",
          tags: ["WA"]
      },
      {
          company: "Compare The Market",
          role: "Systems Engineer Apprentice",
          opens: "2026-12-01",
          closes: "2026-12-22",
          tags: ["CV", "CL"]
      },
      {
          company: "Transport for London",
          role: "Software Testing Level 4 Apprenticeship",
          opens: "2026-12-01",
          closes: "",
          tags: ["CV"]
      },
      {
          company: "Bank of America",
          role: "Global Technology - 2027 Apprentice",
          opens: "2026-11-30",
          closes: "2027-02-14",
          prep: "BAML Prep",
          tags: ["CV", "WA"]
      },
      {
          company: "Deutsche Bank",
          role: "Apprenticeship Programme 2027",
          opens: "2026-11-30",
          closes: "2027-02-21",
          prep: "Cappfinity",
          tags: ["CV"]
      },
      {
          company: "Anglian Water",
          role: "2027 Apprenticeship Programme",
          opens: "2026-11-26",
          closes: "2026-12-11",
          tags: ["CV"]
      },
      {
          company: "Molson Coors",
          role: "Data Insights Apprentice",
          opens: "2026-11-26",
          closes: "",
          tags: ["CV"]
      },
      {
          company: "AJ Bell",
          role: "Degree Apprenticeship",
          opens: "2026-11-24",
          closes: "2027-02-28",
          tags: ["CV", "CL"]
      },
      {
          company: "Mace Construct",
          role: "2027 Apprenticeship",
          opens: "2026-11-24",
          closes: "",
          tags: ["CV"]
      },
      {
          company: "Cisco",
          role: "IT Degree Apprentice (Level 6)",
          opens: "2026-11-16",
          closes: "",
          tags: ["CV", "CL"]
      },
      {
          company: "St James's Place",
          role: "Apprenticeship Programme",
          opens: "2026-11-16",
          closes: "2027-01-08",
          tags: ["CV"]
      },
      {
          company: "CGI",
          role: "Software Engineering Degree Apprenticeship - Manchester Metropolitan University 2027",
          opens: "2026-11-11",
          closes: "",
          tags: ["CV"]
      },
      {
          company: "IBM",
          role: "Digital & Technology Solutions Apprenticeship 2027",
          opens: "2026-11-09",
          closes: "",
          tags: ["CV"]
      },
      {
          company: "Amazon",
          role: "2027 Apprentice",
          opens: "2026-11-06",
          closes: "",
          tags: ["CV"]
      },
      {
          company: "PA Consulting",
          role: "2027 Apprentice - Digital",
          opens: "2026-11-05",
          closes: "",
          prep: "Talent-Q",
          tags: ["CV"]
      },
      {
          company: "Lloyds Banking Group",
          role: "Professional Apprenticeship Programme",
          opens: "2026-11-03",
          closes: "2026-12-16",
          prep: "SHL",
          tags: ["CV"]
      },
      {
          company: "Morgan Stanley",
          role: "2027 Technology Degree Apprenticeship",
          opens: "2026-11-02",
          closes: "",
          prep: "Cut-e",
          tags: ["CV", "CL"]
      },
      {
          company: "Nestlé",
          role: "IT Apprentice",
          opens: "2026-11-02",
          closes: "",
          tags: ["CV", "CL"]
      },
      {
          company: "Babcock",
          role: "2027 Degree Apprenticeship",
          opens: "2026-10-28",
          closes: "2026-12-08",
          tags: ["CV", "CL"]
      },
      {
          company: "Legal & General",
          role: "Apprenticeship - Asset Management Data Programme - 2027",
          opens: "2026-10-28",
          closes: "",
          tags: ["CV", "CL"]
      },
      {
          company: "UBS",
          role: "2027 Apprenticeship - Group Technology Office",
          opens: "2026-10-26",
          closes: "",
          prep: "Talent-Q",
          tags: ["CV"]
      },
      {
          company: "Leonardo",
          role: "Degree Apprentice",
          opens: "2026-10-23",
          closes: "",
          tags: ["CV", "CL"]
      },
      {
          company: "Oliver Wyman",
          role: "Data & Analytics Apprenticeship 2027",
          opens: "2026-10-20",
          closes: "2027-03-12",
          prep: "Oliver Wyman Prep",
          tags: ["CV", "CL"]
      },
      {
          company: "Capgemini",
          role: "Digital and Technology Solutions Degree Apprenticeship 2027",
          opens: "2026-10-15",
          closes: "",
          tags: ["CV", "CL", "WA"]
      },
      {
          company: "EY",
          role: "Degree Apprenticeship - September 2027",
          opens: "2026-10-15",
          closes: "",
          prep: "Cappfinity",
          tags: ["CV"]
      },
      {
          company: "Thales",
          role: "2027 Apprenticeship",
          opens: "2026-10-05",
          closes: "2027-02-17",
          tags: ["CV"]
      },
      {
          company: "Neptune North",
          role: "2027 Digital and Technology Solutions Degree Apprenticeship",
          opens: "2026-10-01",
          closes: "",
          tags: ["CV", "CL"]
      },
      {
          company: "Dole",
          role: "Apprentice Software Developer",
          opens: "2026-09-30",
          closes: "",
          tags: ["CV", "CL", "WA"]
      },
      {
          company: "Goldman Sachs",
          role: "2027 Engineering Apprentice Programme",
          opens: "2026-09-23",
          closes: "",
          prep: "Goldman Sachs Prep",
          tags: ["CV", "CL"]
      },
      {
          company: "RSM",
          role: "Audit Data Analytics School Leaver 2027",
          opens: "2026-09-01",
          closes: "",
          tags: ["CV"]
      }
  ];

  const cardsContainer = document.getElementById("opportunityCards");

  // Only run this feature if the Opportunities page exists.
  if (!cardsContainer) return;

  // Safely display text from the data.
  function escapeHTML(value) {
      return String(value).replace(/[&<>"']/g, character => ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;"
      })[character]);
  }

  // Format dates for display.
  function formatDate(dateString) {
      if (!dateString) return "Not listed";

      const [year, month, day] = dateString.split("-").map(Number);

      return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "2-digit"
      });
  }

  // Create company initials for the icon.
  function getCompanyInitials(company) {
      return company
          .split(/\s+/)
          .map(word => word.charAt(0))
          .join("")
          .slice(0, 2)
          .toUpperCase();
  }


  // Match opportunity employers to the image files in the site folder.
  const companyImageFiles = {
      capgemini: "capgemini.jpeg",
      mbda: "mbda.jpeg",
      intouniversity: "intouni.jpeg",
      accenture: "accenture.jpeg",
      comparethemarket: "comparethemarket.jpeg",
      transportforlondon: "tfl.jpeg",
      bankofamerica: "bankofamerica.jpeg",
      deutschebank: "deutschebank.jpeg",
      anglianwater: "anglianwater.jpeg",
      molsoncoors: "molsoncoors.jpeg",
      ajbell: "ajbell.jpeg",
      maceconstruct: "mace.jpeg",
      cisco: "cisco.jpeg",
      stjamessplace: "stjames'splace.jpeg",
      cgi: "cgi.jpeg",
      ibm: "ibm.jpeg",
      amazon: "amazon.jpeg",
      paconsulting: "pa.jpeg",
      lloydsbankinggroup: "lloyds.jpeg",
      morganstanley: "morganstanley.jpeg",
      nestle: "nestle.jpeg",
      babcock: "babcock.jpeg",
      legalgeneral: "l&g.jpeg",
      ubs: "ubs.jpeg",
      leonardo: "leonardo.jpeg",
      oliverwyman: "oliverwyman.jpeg",
      ey: "ey.jpeg",
      thales: "thales.jpeg",
      neptunenorth: "neptunenorth.jpeg",
      dole: "dole.jpeg",
      goldmansachs: "gs.jpeg",
      rsm: "rsm.jpg"
  };

  function getCompanyImage(company) {
      const key = String(company)
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "");

      const filename = companyImageFiles[key];
      return filename ? filename : null;
  }

  // Generate all opportunity cards.
  cardsContainer.innerHTML = opportunities.map((item, index) => {
      const coverLetter = item.tags.includes("CL")
          ? "required"
          : item.tags.length
              ? "not-required"
              : "unknown";

      const requirementTags = item.tags.length
          ? item.tags.map(tag =>
              `<span class="opp-tag">${escapeHTML(tag)}</span>`
            ).join("")
          : `<span class="opp-tag opp-tag-no">Not listed</span>`;

      const prepHTML = item.prep
          ? `<span class="opp-prep">Preparation: ${escapeHTML(item.prep)}</span>`
          : "";

      const companyImage = getCompanyImage(item.company);

      return `
          <article
              class="opportunity-card"
              data-index="${index}"
              data-status="not-started"
              data-cover-letter="${coverLetter}"
              data-opens="${item.opens}"
              data-opened="${item.opens}"
              data-closes="${item.closes}"
          >

              <div class="opp-card-main">

                  <div class="opp-company-icon">
                      <span class="opp-company-initials">${escapeHTML(getCompanyInitials(item.company))}</span>
                      ${companyImage ? `<img class="opp-company-image" src="${escapeAttr(companyImage)}" alt="" loading="lazy">` : ""}
                  </div>

                  <div class="opp-company-info">

                      <div class="opp-company-heading">
                          <h3>${escapeHTML(item.company)}</h3>
                          <span class="opp-open-badge" data-open-badge>
                              Checking...
                          </span>
                      </div>

                      <p class="opp-role">
                          ${escapeHTML(item.role)}
                      </p>

                      ${prepHTML}

                  </div>
              </div>

              <div class="opp-dates">

                  <div>
                      <span>APPLICATION OPENS</span>
                      <strong>${formatDate(item.opens)}</strong>
                  </div>

                  <div>
                      <span>APPLICATION CLOSES</span>
                      <strong>${formatDate(item.closes)}</strong>
                  </div>

              </div>

              <div class="opp-requirements">

                  <span class="opp-requirements-title">
                      APPLICATION REQUIREMENTS
                  </span>

                  <div class="opp-tags">
                      ${requirementTags}
                  </div>

              </div>

              <div class="opp-card-footer">

                  <label>
                      My status

                      <select class="opp-card-status">
                          <option value="not-started">Not started</option>
                          <option value="interested">Interested</option>
                          <option value="preparing">Preparing application</option>
                          <option value="applied">Applied</option>
                          <option value="assessment">Online assessment</option>
                          <option value="interview">Interview</option>
                          <option value="offer">Offer received</option>
                          <option value="unsuccessful">Unsuccessful</option>
                      </select>
                  </label>

              </div>

          </article>
      `;
  }).join("");

  // If a company image is missing or fails to load, retain the initials.
  cardsContainer.querySelectorAll(".opp-company-image").forEach(image => {
      const initials = image.parentElement.querySelector(".opp-company-initials");

      image.addEventListener("load", () => {
          if (initials) initials.hidden = true;
      }, { once: true });

      image.addEventListener("error", () => {
          image.hidden = true;
          if (initials) initials.hidden = false;
      }, { once: true });

      if (image.complete && image.naturalWidth > 0 && initials) {
          initials.hidden = true;
      } else if (image.complete && image.naturalWidth === 0) {
          image.hidden = true;
      }
  });

  // ==========================================
  // FILTERS AND SEARCH
  // ==========================================

  const cards = [...cardsContainer.querySelectorAll(".opportunity-card")];

  const statusFilter = document.getElementById("oppFilterStatus");
  const openFilter = document.getElementById("oppFilterOpen");
  const coverLetterFilter = document.getElementById("oppFilterCL");
  const searchInput = document.getElementById("oppSearch");
  const clearButton = document.getElementById("oppClearFilters");
  const resultsCount = document.getElementById("oppResultsCount");
  const noResults = document.getElementById("oppNoResults");

  if (
      !statusFilter ||
      !openFilter ||
      !coverLetterFilter ||
      !searchInput ||
      !clearButton ||
      !resultsCount ||
      !noResults
  ) {
      return;
  }

  const RECENTLY_OPENED_DAYS = 14;
  const DAY_IN_MS = 24 * 60 * 60 * 1000;

  // Determine the opening state of a programme.
  function getProgrammeState(card, now) {
      const opens = card.dataset.opens;
      const closes = card.dataset.closes;

      if (!opens) return "unknown";

      const openingDate = new Date(`${opens}T00:00:00`);

      if (Number.isNaN(openingDate.getTime())) return "unknown";

      if (now < openingDate) return "upcoming";

      // No closing date means the screenshot did not list one.
      if (!closes) return "no-deadline";

      const closingDate = new Date(`${closes}T23:59:59`);

      if (Number.isNaN(closingDate.getTime())) return "unknown";

      return now <= closingDate ? "open" : "closed";
  }

  // Update each card's open-status badge.
  function updateOpenBadge(card, now) {
      const badge = card.querySelector("[data-open-badge]");
      if (!badge) return;

      const state = getProgrammeState(card, now);

      badge.classList.remove(
          "is-open",
          "is-upcoming",
          "is-closed"
      );

      const labels = {
          open: "OPEN NOW",
          upcoming: "OPENING SOON",
          closed: "CLOSED",
          "no-deadline": "NO DEADLINE LISTED",
          unknown: "DATES NOT LISTED"
      };

      badge.textContent = labels[state];

      if (state === "open") badge.classList.add("is-open");
      if (state === "upcoming") badge.classList.add("is-upcoming");
      if (state === "closed") badge.classList.add("is-closed");
  }

  // Apply all filters together.
  function applyOpportunityFilters() {
      const now = new Date();

      const selectedStatus = statusFilter.value;
      const selectedOpenState = openFilter.value;
      const selectedCoverLetter = coverLetterFilter.value;
      const searchTerm = searchInput.value.trim().toLowerCase();

      let visibleCount = 0;

      cards.forEach(card => {
          updateOpenBadge(card, now);

          const programmeState = getProgrammeState(card, now);
          const status = card.dataset.status;
          const coverLetter = card.dataset.coverLetter;

          const openedAt = card.dataset.opened
              ? new Date(`${card.dataset.opened}T00:00:00`)
              : null;

          const isRecentlyOpened =
              openedAt &&
              !Number.isNaN(openedAt.getTime()) &&
              now >= openedAt &&
              now - openedAt <= RECENTLY_OPENED_DAYS * DAY_IN_MS &&
              programmeState !== "closed";

          const matchesStatus =
              selectedStatus === "all" ||
              status === selectedStatus;

          const matchesOpenState =
              selectedOpenState === "all" ||
              (
                  selectedOpenState === "open" &&
                  programmeState === "open"
              ) ||
              (
                  selectedOpenState === "recent" &&
                  isRecentlyOpened
              );

          const matchesCoverLetter =
              selectedCoverLetter === "all" ||
              coverLetter === selectedCoverLetter;

          const matchesSearch =
              card.textContent.toLowerCase().includes(searchTerm);

          const shouldShow =
              matchesStatus &&
              matchesOpenState &&
              matchesCoverLetter &&
              matchesSearch;

          card.hidden = !shouldShow;

          if (shouldShow) visibleCount++;
      });

      resultsCount.textContent = visibleCount;
      noResults.hidden = visibleCount !== 0;
  }

  // Personal status dropdowns.
  cards.forEach(card => {
      const statusSelect = card.querySelector(".opp-card-status");

      if (!statusSelect) return;

      statusSelect.addEventListener("change", () => {
          card.dataset.status = statusSelect.value;
          applyOpportunityFilters();
      });
  });

  // Filter and search listeners.
  statusFilter.addEventListener("change", applyOpportunityFilters);
  openFilter.addEventListener("change", applyOpportunityFilters);
  coverLetterFilter.addEventListener("change", applyOpportunityFilters);
  searchInput.addEventListener("input", applyOpportunityFilters);

  // Clear filters without resetting personal statuses.
  clearButton.addEventListener("click", () => {
      statusFilter.value = "all";
      openFilter.value = "all";
      coverLetterFilter.value = "all";
      searchInput.value = "";

      applyOpportunityFilters();
  });

  // Initial display.
  applyOpportunityFilters();
})();


/* ======================================================
   PROAPPRENTICE ACCESSIBILITY: TEXT TO SPEECH

   - Adds a top-right gear menu if the HTML does not have one.
   - Builds a vertical dropdown containing Listen / Pause /
     Resume / Stop controls.
   - Reads the active SPA page, or the open team-profile dialog.
   - Moves the gear into a native dialog's top layer while open.
====================================================== */

(() => {
  // ----------------------------------------------------
  // BUILD / NORMALISE THE WIDGET MARKUP
  // ----------------------------------------------------

  let widget = document.querySelector(".tts-widget");

  if (!widget) {
    widget = document.createElement("div");
    widget.className = "tts-widget";
    document.body.appendChild(widget);
  }

  widget.setAttribute("role", "group");
  widget.setAttribute("aria-label", "Text-to-speech controls");

  let toggle = widget.querySelector("#tts-toggle") || document.getElementById("tts-toggle");
  if (!toggle) {
    toggle = document.createElement("button");
    toggle.type = "button";
    toggle.id = "tts-toggle";
    toggle.className = "tts-toggle";
    toggle.textContent = "⚙";
    widget.insertBefore(toggle, widget.firstChild);
  } else if (toggle.parentElement !== widget) {
    widget.insertBefore(toggle, widget.firstChild);
  }

  toggle.classList.add("tts-toggle");
  toggle.setAttribute("aria-label", "Open speech controls");
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", "tts-panel");
  toggle.title = "Accessibility and speech settings";

  let panel = widget.querySelector("#tts-panel") || document.getElementById("tts-panel");
  if (!panel) {
    panel = document.createElement("div");
    panel.id = "tts-panel";
    panel.className = "tts-panel";
    panel.hidden = true;
    widget.appendChild(panel);
  } else if (panel.parentElement !== widget) {
    widget.appendChild(panel);
  }

  panel.classList.add("tts-panel");
  panel.setAttribute("aria-label", "Speech controls");

  let panelHeading = panel.querySelector(".tts-panel-heading");
  if (!panelHeading) {
    panelHeading = document.createElement("div");
    panelHeading.className = "tts-panel-heading";
    panelHeading.innerHTML = "<strong>Accessibility</strong><span>Listen to this page</span>";
    panel.insertBefore(panelHeading, panel.firstChild);
  }

  function ensureButton(id, label, symbol) {
    let button = panel.querySelector(`#${id}`) || widget.querySelector(`#${id}`) || document.getElementById(id);

    if (!button) {
      button = document.createElement("button");
      button.type = "button";
      button.id = id;
      const icon = document.createElement("span");
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = symbol;
      button.append(icon, document.createTextNode(` ${label}`));
    }

    button.classList.add("tts-action");
    if (button.parentElement !== panel) panel.appendChild(button);
    button.setAttribute("aria-label", label);
    return button;
  }

  const startButton = ensureButton("tts-start", "Listen to this section", "▶");
  const pauseButton = ensureButton("tts-pause", "Pause reading", "Ⅱ");
  const resumeButton = ensureButton("tts-resume", "Resume reading", "▶");
  const stopButton = ensureButton("tts-stop", "Stop reading", "■");

  let status = panel.querySelector("#tts-status") || document.getElementById("tts-status");
  if (!status) {
    status = document.createElement("p");
    status.id = "tts-status";
    panel.appendChild(status);
  } else if (status.parentElement !== panel) {
    panel.appendChild(status);
  }

  status.classList.remove("tts-visually-hidden");
  status.classList.add("tts-status");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.setAttribute("aria-atomic", "true");
  if (!status.textContent.trim()) status.textContent = "Ready to read.";

  // Add dependable widget styling from this JS file as well. This means
  // the gear still works if the matching CSS has not been pasted in yet.
  if (!document.getElementById("tts-runtime-styles")) {
    const style = document.createElement("style");
    style.id = "tts-runtime-styles";
    style.textContent = `
      .tts-widget {
        position: fixed !important;
        top: 18px !important;
        right: 20px !important;
        bottom: auto !important;
        left: auto !important;
        z-index: 2147483647 !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: flex-end !important;
        gap: 10px !important;
        max-width: calc(100vw - 24px) !important;
        font-family: inherit;
      }
      .tts-toggle {
        width: 52px !important;
        height: 52px !important;
        flex: 0 0 52px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        padding: 0 !important;
        border: 2px solid #DCAFFF !important;
        border-radius: 14px !important;
        background: #A100FF !important;
        color: #FFFFFF !important;
        font-size: 26px !important;
        line-height: 1 !important;
        cursor: pointer !important;
        box-shadow: 0 5px 20px rgba(0,0,0,.4) !important;
      }
      .tts-toggle:hover { background: #7500C0 !important; }
      .tts-panel {
        box-sizing: border-box !important;
        width: 280px !important;
        max-width: calc(100vw - 24px) !important;
        padding: 16px !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: stretch !important;
        gap: 10px !important;
        background: #100D16 !important;
        color: #FFFFFF !important;
        border: 1px solid #A100FF !important;
        border-radius: 15px !important;
        box-shadow: 0 8px 30px rgba(0,0,0,.55) !important;
      }
      .tts-panel[hidden] { display: none !important; }
      .tts-panel-heading {
        display: flex !important;
        flex-direction: column !important;
        gap: 4px !important;
        padding: 0 0 12px !important;
        border-bottom: 1px solid #51415F !important;
      }
      .tts-panel-heading strong { color: #FFFFFF !important; font-size: 18px !important; }
      .tts-panel-heading span { color: #DCAFFF !important; font-size: 14px !important; }
      .tts-panel button.tts-action {
        box-sizing: border-box !important;
        width: 100% !important;
        min-height: 46px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: flex-start !important;
        gap: 10px !important;
        padding: 10px 13px !important;
        border: 1px solid #A100FF !important;
        border-radius: 9px !important;
        background: #460073 !important;
        color: #FFFFFF !important;
        font-family: inherit !important;
        font-size: 15px !important;
        font-weight: 650 !important;
        line-height: 1.3 !important;
        text-align: left !important;
        cursor: pointer !important;
      }
      .tts-panel button.tts-action:hover:not(:disabled) { background: #7500C0 !important; }
      .tts-panel button.tts-action:disabled {
        background: #28232E !important;
        color: #B9B2C1 !important;
        border-color: #51495A !important;
        cursor: not-allowed !important;
        opacity: 1 !important;
      }
      .tts-panel button:focus-visible, .tts-toggle:focus-visible {
        outline: 3px solid #FFFFFF !important;
        outline-offset: 3px !important;
      }
      .tts-status { margin: 2px 0 0 !important; color: #E7D5F7 !important; font-size: 13px !important; line-height: 1.5 !important; }
    `;
    document.head.appendChild(style);
  }

  // Keep the gear in a stable corner. Recalculate only when the
  // viewport or header layout changes. Do NOT observe inline nav styles:
  // the liquid-glass indicator updates those styles during hover, and
  // that must never move the accessibility widget.
  function setWidgetPosition({ top, bottom, right }) {
    const values = { top, bottom, right };

    Object.entries(values).forEach(([property, value]) => {
      if (widget.style.getPropertyValue(property) !== value) {
        widget.style.setProperty(property, value, "important");
      }
    });
  }

  function positionWidgetToAvoidHeader() {
    if (!widget || !toggle) return;

    // Inside a native team dialog, keep the widget beside the close button.
    if (widget.parentElement && widget.parentElement.tagName === "DIALOG") {
      setWidgetPosition({ top: "18px", bottom: "auto", right: "64px" });
      return;
    }

    const topOffset = 18;
    const rightOffset = 20;
    const gearBox = toggle.getBoundingClientRect();
    const gearWidth = gearBox.width || 52;
    const gearHeight = gearBox.height || 52;

    // Work out where the gear WOULD be in the top-right corner without
    // first moving it there. This avoids position-flipping feedback loops.
    const topCandidate = {
      left: window.innerWidth - rightOffset - gearWidth,
      right: window.innerWidth - rightOffset,
      top: topOffset,
      bottom: topOffset + gearHeight
    };

    const headerControls = [
      document.querySelector(".site-header nav"),
      document.querySelector(".site-header .menu-toggle")
    ].filter(Boolean);

    const overlapsHeaderControl = headerControls.some(element => {
      const computed = window.getComputedStyle(element);
      if (
        computed.display === "none" ||
        computed.visibility === "hidden" ||
        !element.getClientRects().length
      ) {
        return false;
      }

      const rect = element.getBoundingClientRect();
      const gap = 8;
      return topCandidate.left < rect.right + gap &&
             topCandidate.right > rect.left - gap &&
             topCandidate.top < rect.bottom + gap &&
             topCandidate.bottom > rect.top - gap;
    });

    // At narrow/zoomed viewports, or when the top-right would overlap
    // navigation, use the bottom-right position until the layout changes.
    if (window.innerWidth <= 900 || overlapsHeaderControl) {
      setWidgetPosition({ top: "auto", bottom: "18px", right: "18px" });
    } else {
      setWidgetPosition({ top: "18px", bottom: "auto", right: "20px" });
    }
  }

  positionWidgetToAvoidHeader();
  window.addEventListener("resize", positionWidgetToAvoidHeader, { passive: true });
  window.addEventListener("orientationchange", positionWidgetToAvoidHeader, { passive: true });

  const watchedHeader = document.querySelector(".site-header");
  if (watchedHeader && "ResizeObserver" in window) {
    const headerResizeObserver = new ResizeObserver(() => {
      positionWidgetToAvoidHeader();
    });
    headerResizeObserver.observe(watchedHeader);
  }

  // Intentionally no MutationObserver on nav style/class attributes.
  // The liquid-glass hover indicator changes nav inline styles; reacting
  // to those cosmetic updates caused the gear to jump between corners.

  // ----------------------------------------------------
  // FEATURE SUPPORT
  // ----------------------------------------------------

  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
    status.textContent = "Text-to-speech is not supported in this browser. Try a recent version of Chrome, Edge or Safari.";
    startButton.disabled = true;
    pauseButton.disabled = true;
    resumeButton.disabled = true;
    stopButton.disabled = true;
    return;
  }

  const speech = window.speechSynthesis;
  let chunks = [];
  let currentChunk = 0;
  let session = 0;
  let isReading = false;
  let activeReadWasDialog = false;
  let widgetHome = null;

  // ----------------------------------------------------
  // GEAR MENU
  // ----------------------------------------------------

  function setPanelOpen(open) {
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close speech controls" : "Open speech controls");
  }

  toggle.addEventListener("click", event => {
    event.preventDefault();
    event.stopPropagation();
    setPanelOpen(panel.hidden);
  });

  panel.addEventListener("click", event => event.stopPropagation());

  document.addEventListener("click", event => {
    if (!widget.contains(event.target)) setPanelOpen(false);
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !panel.hidden) {
      event.preventDefault();
      event.stopPropagation();
      setPanelOpen(false);
      toggle.focus();
    }
  });

  // ----------------------------------------------------
  // KEEP THE WIDGET ABOVE NATIVE MODAL DIALOGS
  // ----------------------------------------------------

  function mountWidgetInDialog(dialog) {
    if (!dialog || !widget) return;

    if (widget.parentElement !== dialog) {
      widgetHome = {
        parent: widget.parentNode,
        nextSibling: widget.nextSibling,
        styleAttribute: widget.getAttribute("style")
      };
      dialog.appendChild(widget);
    }

    setPanelOpen(false);

    // Keep clear of the dialog's own close (×) button.
    widget.style.setProperty("position", "fixed", "important");
    widget.style.setProperty("top", "18px", "important");
    widget.style.setProperty("right", "64px", "important");
    widget.style.setProperty("bottom", "auto", "important");
    widget.style.setProperty("left", "auto", "important");
    widget.style.setProperty("z-index", "2147483647", "important");
    positionWidgetToAvoidHeader();
  }

  function restoreWidget() {
    if (activeReadWasDialog) {
      stopReading("Reading stopped because the team profile was closed.");
    }

    if (!widgetHome) return;

    const { parent, nextSibling, styleAttribute } = widgetHome;
    const destination = parent && parent.isConnected ? parent : document.body;
    const anchor = nextSibling && nextSibling.parentNode === destination ? nextSibling : null;

    destination.insertBefore(widget, anchor);

    if (styleAttribute === null) {
      widget.removeAttribute("style");
    } else {
      widget.setAttribute("style", styleAttribute);
    }

    widgetHome = null;
    positionWidgetToAvoidHeader();
  }

  // ----------------------------------------------------
  // PAGE / DIALOG VISIBILITY
  // ----------------------------------------------------

  function isRendered(element) {
    let current = element;

    while (current && current !== document.documentElement) {
      if (current.hidden || current.getAttribute("aria-hidden") === "true") return false;

      const computed = window.getComputedStyle(current);
      if (
        computed.display === "none" ||
        computed.visibility === "hidden" ||
        computed.visibility === "collapse"
      ) return false;

      current = current.parentElement;
    }

    return true;
  }

  function getCurrentContentRoot() {
    // An open native dialog is the current context, not the page behind it.
    const openDialog = Array.from(document.querySelectorAll("dialog[open]"))
      .find(dialog => isRendered(dialog));

    if (openDialog) {
      return (
        openDialog.querySelector("[data-speech-content]") ||
        openDialog.querySelector(".team-dialog-text") ||
        openDialog
      );
    }

    const main =
      document.querySelector("main") ||
      document.querySelector('[role="main"]') ||
      document.querySelector("#main-content") ||
      document.body;

    // This site is a single-page app: exactly one .page has .active.
    const activePage = main.querySelector(".page.active") || document.querySelector(".page.active");
    if (activePage && isRendered(activePage)) return activePage;

    // Generic fallback for pages/sections using active-state classes.
    const candidates = Array.from(
      main.querySelectorAll("[data-page-content], .page, .page-section, section, article")
    ).filter(element => {
      if (!isRendered(element)) return false;
      const rect = element.getBoundingClientRect();
      return rect.width > 0 || rect.height > 0;
    });

    const active = candidates.find(element =>
      element.matches('.active, .current, .is-active, [aria-current="page"], [data-active="true"]')
    );
    if (active) return active;

    return candidates[0] || main;
  }

  // ----------------------------------------------------
  // EXTRACT THE VISIBLE CONTENT
  // ----------------------------------------------------

  const skipTags = new Set([
    "SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "NAV", "HEADER", "FOOTER",
    "ASIDE", "INPUT", "TEXTAREA", "SELECT", "OPTION"
  ]);

  const blockTags = new Set([
    "ADDRESS", "ARTICLE", "BLOCKQUOTE", "BR", "DIV", "FIGCAPTION", "FIGURE",
    "H1", "H2", "H3", "H4", "H5", "H6", "LI", "MAIN", "P", "SECTION",
    "TABLE", "TR", "UL", "OL"
  ]);

  function extractText(node) {
    if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || "";
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    if (!isRendered(node)) return "";

    const tag = node.tagName;
    if (skipTags.has(tag) || node.classList.contains("tts-widget")) return "";

    if (tag === "IMG") {
      const alt = node.getAttribute("alt");
      return alt ? ` ${alt} ` : "";
    }

    if (tag === "BR") return "\n";

    const content = Array.from(node.childNodes).map(extractText).join("");
    return blockTags.has(tag) ? `\n${content}\n` : content;
  }

  function getCurrentPageText() {
    const root = getCurrentContentRoot();
    const text = extractText(root)
      .replace(/[ \t]+/g, " ")
      .replace(/ *\n */g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    return { root, text };
  }

  // ----------------------------------------------------
  // SPLIT LONG TEXT INTO SHORT SPEECH UTTERANCES
  // ----------------------------------------------------

  function splitText(text, maxLength = 1200) {
    const result = [];

    while (text.length > maxLength) {
      let splitAt = Math.max(
        text.lastIndexOf(". ", maxLength),
        text.lastIndexOf("? ", maxLength),
        text.lastIndexOf("! ", maxLength),
        text.lastIndexOf("\n", maxLength)
      );

      if (splitAt < maxLength * 0.45) splitAt = text.lastIndexOf(" ", maxLength);
      if (splitAt < maxLength * 0.45) splitAt = maxLength;

      result.push(text.slice(0, splitAt + 1).trim());
      text = text.slice(splitAt + 1).trim();
    }

    if (text) result.push(text);
    return result;
  }

  // ----------------------------------------------------
  // BUTTON STATES AND SPEECH QUEUE
  // ----------------------------------------------------

  function updateControls(state) {
    pauseButton.disabled = state !== "playing";
    resumeButton.disabled = state !== "paused";
    stopButton.disabled = state !== "playing" && state !== "paused";
  }

  function stopReading(message = "Reading stopped.") {
    if (!isReading) return;

    isReading = false;
    session++;
    speech.cancel();
    chunks = [];
    currentChunk = 0;
    activeReadWasDialog = false;
    status.textContent = message;
    updateControls("stopped");
  }

  function speakNext(activeSession) {
    if (activeSession !== session) return;

    if (currentChunk >= chunks.length) {
      isReading = false;
      chunks = [];
      currentChunk = 0;
      status.textContent = "Finished reading this section.";
      activeReadWasDialog = false;
      updateControls("finished");
      return;
    }

    const utterance = new SpeechSynthesisUtterance(chunks[currentChunk]);
    utterance.lang = document.documentElement.lang || "en-GB";
    utterance.rate = 1;
    utterance.pitch = 1;

    utterance.onend = () => {
      if (activeSession !== session) return;
      currentChunk++;
      speakNext(activeSession);
    };

    utterance.onerror = event => {
      if (activeSession !== session) return;
      if (event.error === "canceled" || event.error === "interrupted") return;

      isReading = false;
      status.textContent = "There was a problem reading this section.";
      activeReadWasDialog = false;
      updateControls("finished");
    };

    speech.speak(utterance);
  }

  // ----------------------------------------------------
  // LISTEN / PAUSE / RESUME / STOP
  // ----------------------------------------------------

  startButton.addEventListener("click", () => {
    const { root, text } = getCurrentPageText();

    if (!text) {
      status.textContent = "No visible content was found in this section.";
      return;
    }

    session++;
    speech.cancel();
    chunks = splitText(text);
    currentChunk = 0;
    isReading = true;
    activeReadWasDialog = Boolean(root.closest && root.closest("dialog[open]"));

    const heading = root.querySelector("h1, h2, h3");
    const sectionName = heading ? heading.textContent.trim() : "the current section";

    status.textContent = `Reading ${sectionName}.`;
    updateControls("playing");
    speakNext(session);
  });

  pauseButton.addEventListener("click", () => {
    speech.pause();
    status.textContent = "Reading paused.";
    updateControls("paused");
  });

  resumeButton.addEventListener("click", () => {
    speech.resume();
    status.textContent = "Reading resumed.";
    updateControls("playing");
  });

  stopButton.addEventListener("click", () => {
    stopReading("Reading stopped.");
  });

  // Expose only the two small hooks needed by the team-profile dialog
  // and the page navigation function above.
  window.ProApprenticeTTS = {
    mountWidgetInDialog,
    restoreWidget,
    stopReading
  };

  setPanelOpen(false);
  updateControls("stopped");
})();
