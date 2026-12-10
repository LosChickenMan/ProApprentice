/* =========================================================
   PROAPPRENTICE OA PREP — DEMO FRONTEND MODULE
   Adds OA Prep to the existing single-page site without
   replacing the site's main app.js.

   Demo storage: sessionStorage only.
   Coding execution: requires a separate isolated runner.
========================================================= */
(() => {
  "use strict";

  const STORAGE_KEY = "proapprentice_oa_prep_v1";
  const CODE_RUNNER_READY = Boolean(window.PROAPPRENTICE_OA_CODE_RUNNER_URL);
  const CODE_RUNNER_URL = window.PROAPPRENTICE_OA_CODE_RUNNER_URL || "";
  const LANGUAGES = ["Python", "JavaScript", "Java", "C++", "C#"];
  const CATEGORY_ORDER = ["numerical", "verbal", "sjt", "coding"];

  const CATEGORY_META = {
    numerical: {
      title: "Numerical Reasoning",
      short: "Numerical",
      number: "01",
      description: "Work with percentages, ratios, data, averages and practical calculations.",
      details: "15 questions · 15 minutes · 150 marks",
      time: 15 * 60,
      extraTime: 22.5 * 60,
      marks: 150,
      modes: ["practice", "exam", "review"]
    },
    verbal: {
      title: "Verbal Reasoning",
      short: "Verbal",
      number: "02",
      description: "Read short workplace passages and decide what the evidence supports.",
      details: "15 questions · 15 minutes · 150 marks",
      time: 15 * 60,
      extraTime: 22.5 * 60,
      marks: 150,
      modes: ["practice", "exam", "review"]
    },
    sjt: {
      title: "Situational Judgement",
      short: "SJT",
      number: "03",
      description: "Make decisions in realistic workplace, technology and apprenticeship scenarios.",
      details: "15 scenarios · 15 minutes · 150 marks",
      time: 15 * 60,
      extraTime: 22.5 * 60,
      marks: 150,
      modes: ["practice", "exam", "review"]
    },
    coding: {
      title: "Coding Preparation",
      short: "Coding",
      number: "04",
      description: "Tackle three employer-style programming challenges in one timed examination.",
      details: "3 challenges · 60 minutes · 30 marks",
      time: 60 * 60,
      extraTime: 90 * 60,
      marks: 30,
      modes: ["exam"]
    }
  };

  const NUMERICAL = [
    { id: "n1", topic: "Percentages", difficulty: "Easy", type: "mcq", prompt: "A technology company has an annual training budget of £800. It allocates 15% of this budget towards purchasing software licences. How much money is allocated towards software licences?", options: [["A", "£100"], ["B", "£110"], ["C", "£120"], ["D", "£140"]], answer: "C", explanation: "15% of £800 is £800 × 0.15 = £120." },
    { id: "n2", topic: "Ratios and proportion", difficulty: "Medium", type: "mcq", prompt: "A company's IT support department has junior and senior support staff in the ratio 3:5. There are 96 members of staff altogether. How many more senior support staff are there than junior support staff?", options: [["A", "18"], ["B", "24"], ["C", "30"], ["D", "36"]], answer: "B", explanation: "There are 8 ratio parts. Each part is 96 ÷ 8 = 12. The difference is 2 parts, so 2 × 12 = 24." },
    { id: "n3", topic: "Averages", difficulty: "Hard", type: "number", prompt: "A website records 68, 74, 81 and 77 new users over four consecutive weeks. The company wants its average number of new users over five weeks to be 78. How many new users must the website record in Week 5 to achieve this average?", answer: 90, tolerance: 0.001, unit: "whole number", explanation: "The required five-week total is 78 × 5 = 390. The first four weeks total 300. Therefore, Week 5 must be 390 − 300 = 90." },
    { id: "n4", topic: "Data interpretation", difficulty: "Easy", type: "mcq", prompt: "A recruitment company receives applications across four technology departments. Software Development receives 48 applications, Cybersecurity receives 36, Data Analytics receives 27, and IT Support receives 39. How many more applications did Software Development receive than Data Analytics?", options: [["A", "15"], ["B", "18"], ["C", "21"], ["D", "24"]], answer: "C", explanation: "Subtract Data Analytics from Software Development: 48 − 27 = 21." },
    { id: "n5", topic: "Financial mathematics", difficulty: "Hard", type: "number", prompt: "A laptop originally costs £950 before VAT. The supplier offers a 12% discount. VAT of 20% is then applied to the discounted price. What is the final price of the laptop, including VAT?", answer: 1003.2, tolerance: 0.005, unit: "pounds to two decimal places", explanation: "The discounted price is £950 × 0.88 = £836. VAT adds 20%: £836 × 1.20 = £1,003.20." },
    { id: "n6", topic: "Fractions and decimals", difficulty: "Medium", type: "number", prompt: "A data processing system processes 2.4 million records. Three-fifths of these records are processed during the first stage. How many million records are processed during the first stage?", answer: 1.44, tolerance: 0.001, unit: "millions", explanation: "Multiply 2.4 by three-fifths: 2.4 × 3 ÷ 5 = 1.44 million records." },
    { id: "n7", topic: "Rates and time", difficulty: "Easy", type: "mcq", prompt: "A technology company uploads 180 GB of data to its cloud storage system at a constant rate of 60 GB per hour. How long will it take to upload all the data?", options: [["A", "2 hours"], ["B", "3 hours"], ["C", "4 hours"], ["D", "5 hours"]], answer: "B", explanation: "Time equals data divided by rate: 180 ÷ 60 = 3 hours." },
    { id: "n8", topic: "Percentages", difficulty: "Hard", type: "number", prompt: "A software subscription increases in price by 15%. Following the increase, the subscription costs £230 per month. What was the original monthly subscription price before the increase?", answer: 200, tolerance: 0.005, unit: "pounds", explanation: "£230 represents 115% of the original price. Divide by 1.15: £230 ÷ 1.15 = £200." },
    { id: "n9", topic: "Data interpretation", difficulty: "Medium", type: "number", prompt: "A company's IT helpdesk records 120 support tickets in Week 1, 150 in Week 2, 135 in Week 3 and 195 in Week 4. What was the percentage increase in tickets received between Week 1 and Week 4?", answer: 62.5, tolerance: 0.005, unit: "percentage", explanation: "The increase is 195 − 120 = 75. Divide by the original 120 and multiply by 100: 75 ÷ 120 × 100 = 62.5%." },
    { id: "n10", topic: "Ratios and proportion", difficulty: "Easy", type: "mcq", prompt: "A company divides its cloud storage capacity between archived files and active files in the ratio 2:7. The total available storage is 81 TB. How much storage is allocated to archived files?", options: [["A", "9 TB"], ["B", "18 TB"], ["C", "27 TB"], ["D", "36 TB"]], answer: "B", explanation: "There are 9 ratio parts. Each part is 81 ÷ 9 = 9 TB. Archived files receive 2 parts: 18 TB." },
    { id: "n11", topic: "Averages", difficulty: "Medium", type: "number", prompt: "A website receives an average of 1,250 downloads per day over a four-day period. The first three days recorded 1,100, 1,350 and 1,200 downloads. How many downloads were recorded on Day 4?", answer: 1350, tolerance: 0.001, unit: "whole number", explanation: "The four-day total must be 1,250 × 4 = 5,000. The first three days total 3,650. Day 4 is 5,000 − 3,650 = 1,350." },
    { id: "n12", topic: "Financial mathematics", difficulty: "Hard", type: "number", prompt: "A company purchases 18 headsets at £32.50 each. The supplier offers a 10% discount on the total headset cost. A separate delivery charge of £24 is then added. How much does the company pay altogether?", answer: 550.5, tolerance: 0.005, unit: "pounds to two decimal places", explanation: "The original cost is 18 × £32.50 = £585. After a 10% discount: £585 × 0.90 = £526.50. Add £24 delivery: £550.50." },
    { id: "n13", topic: "Rates and time", difficulty: "Easy", type: "mcq", prompt: "Five IT assistants can process 120 support records in four hours. Assuming all assistants work at the same constant rate, how many records could three assistants process in the same four-hour period?", options: [["A", "60"], ["B", "72"], ["C", "90"], ["D", "100"]], answer: "B", explanation: "Three assistants are three-fifths of the original team. 120 × 3 ÷ 5 = 72 records." },
    { id: "n14", topic: "Data interpretation", difficulty: "Hard", type: "number", prompt: "A company compares the productivity of four technical support teams. Team A resolves 84 tickets in 7 hours; Team B resolves 96 in 8 hours; Team C resolves 105 in 7 hours; and Team D resolves 110 in 10 hours. By what percentage is Team C's hourly productivity greater than Team A's hourly productivity?", answer: 25, tolerance: 0.005, unit: "percentage", explanation: "Team A resolves 84 ÷ 7 = 12 tickets per hour. Team C resolves 105 ÷ 7 = 15 per hour. The increase is (15 − 12) ÷ 12 × 100 = 25%." },
    { id: "n15", topic: "Percentages", difficulty: "Medium", type: "mcq", prompt: "A computer accessory originally costs £250. During a sale, its price is reduced to £212.50. What percentage reduction has been applied to the original price?", options: [["A", "12%"], ["B", "15%"], ["C", "17.5%"], ["D", "20%"]], answer: "B", explanation: "The reduction is £250 − £212.50 = £37.50. Divide by the original £250 and multiply by 100: 15%." }
  ];

  const VERBAL_PASSAGES = [
    {
      title: "Passage 1 — Flexible working",
      text: "Northstar Digital introduced a flexible-working policy in January. Employees may work remotely for up to two days each week. Each department chooses its own mandatory office day. Customer-support staff must be available during their published shifts. After six months, HR surveyed employees; 78% of respondents said the policy improved their work-life balance. The report did not compare productivity before and after the policy."
    },
    {
      title: "Passage 2 — Technology investment",
      text: "Ridgeway College began replacing desktop computers with laptops in September. The first phase covered the science and business departments, where 120 laptops were issued. The IT team completed setup over three weeks. Other departments are scheduled to receive devices in spring, subject to budget approval. Staff training is available both in person and online. The college has not yet published figures comparing student performance before and after the upgrade."
    },
    {
      title: "Passage 3 — Apprenticeship recruitment",
      text: "ByteWorks recruited 24 apprentices for its software and data teams this year. Each apprentice follows a 12-month development programme, combining practical projects with weekly training sessions. Apprentices are assigned a workplace mentor, and progress is reviewed every three months. The company received more than 300 applications. It has not disclosed how many applicants were interviewed, or whether it plans to increase apprentice numbers next year."
    }
  ];

  const VERBAL = [
    { id: "v1", passage: 0, difficulty: "Easy", prompt: "Employees can work remotely for as many as two days per week.", answer: "true", explanation: "The passage explicitly says employees may work remotely for up to two days each week." },
    { id: "v2", passage: 0, difficulty: "Medium", prompt: "All departments have the same mandatory office day.", answer: "cannot", explanation: "Each department chooses its own day. The passage does not say whether the chosen days are the same or different." },
    { id: "v3", passage: 0, difficulty: "Hard", prompt: "The introduction of flexible working increased employee productivity.", answer: "cannot", explanation: "The report did not compare productivity before and after the policy, so this cannot be established." },
    { id: "v4", passage: 0, difficulty: "Easy", prompt: "Customer-support staff must remain available during their published shifts.", answer: "true", explanation: "This requirement is explicitly stated in the passage." },
    { id: "v5", passage: 0, difficulty: "Medium", prompt: "More than three-quarters of the surveyed employees said flexible working improved their work-life balance.", answer: "true", explanation: "78% is greater than 75%, so the statement is true." },
    { id: "v6", passage: 1, difficulty: "Hard", prompt: "Every department at Ridgeway College received laptops in September.", answer: "false", explanation: "The first phase covered only the science and business departments. Other departments are scheduled for a later phase." },
    { id: "v7", passage: 1, difficulty: "Easy", prompt: "A total of 120 laptops were issued during the first phase.", answer: "true", explanation: "The passage explicitly states that 120 laptops were issued." },
    { id: "v8", passage: 1, difficulty: "Medium", prompt: "The IT team took less than one month to complete the initial laptop setup.", answer: "true", explanation: "Three weeks is less than one month." },
    { id: "v9", passage: 1, difficulty: "Hard", prompt: "Staff can access laptop training without attending an in-person session.", answer: "true", explanation: "The passage says training is available online as well as in person." },
    { id: "v10", passage: 1, difficulty: "Easy", prompt: "All remaining departments will definitely receive their laptops in spring.", answer: "cannot", explanation: "The rollout is subject to budget approval. The passage does not establish that it will definitely happen." },
    { id: "v11", passage: 2, difficulty: "Medium", prompt: "Every apprentice recruited by ByteWorks is assigned a workplace mentor.", answer: "true", explanation: "The passage states that apprentices are assigned a workplace mentor." },
    { id: "v12", passage: 2, difficulty: "Hard", prompt: "ByteWorks interviewed fewer than 100 applicants.", answer: "cannot", explanation: "The number of applicants interviewed has not been disclosed." },
    { id: "v13", passage: 2, difficulty: "Easy", prompt: "ByteWorks received more than 300 applications.", answer: "true", explanation: "The passage explicitly states that the company received more than 300 applications." },
    { id: "v14", passage: 2, difficulty: "Medium", prompt: "Apprentices participate in training sessions every week.", answer: "true", explanation: "The development programme includes weekly training sessions." },
    { id: "v15", passage: 2, difficulty: "Hard", prompt: "ByteWorks will recruit more apprentices next year than it did this year.", answer: "cannot", explanation: "The company has not disclosed whether it plans to increase apprentice numbers next year." }
  ];

  const SJT = [
    { id: "s1", category: "Teamwork and collaboration", difficulty: "Easy", prompt: "You're working on a team project with three other apprentices. One teammate has repeatedly missed their deadlines, and the rest of the team is struggling to finish the project before its final presentation.", options: { A: "Ignore the situation and concentrate entirely on your own assigned work.", B: "Publicly point out in the group chat that your teammate is letting everyone down.", C: "Speak privately with your teammate to understand why they're struggling.", D: "Offer to review the remaining work and help the team agree on a fair redistribution of tasks.", E: "Complete your teammate's remaining work yourself without discussing the situation." }, benchmark: ["B", "A", "E", "C", "D"], feedback: "The strongest response combines understanding the teammate's situation with constructive support and a fair plan for the team. Public criticism and silently taking over the work are less constructive." },
    { id: "s2", category: "Teamwork and collaboration", difficulty: "Medium", prompt: "You're working on a software project. Two teammates disagree about which technology should be used. Both believe their preferred option is better, and the disagreement is delaying progress.", options: { A: "Dismiss your teammate's suggestion and continue with your preferred approach.", B: "Encourage both teammates to explain their reasoning and compare their suggestions against the project requirements.", C: "Ask a manager to make the decision immediately without attempting to resolve the disagreement.", D: "Suggest combining both approaches without checking whether they are compatible.", E: "Propose testing both approaches on a small scale before deciding which is most suitable." }, benchmark: ["A", "D", "C", "B", "E"], feedback: "Comparing options against requirements and testing them on a small scale helps the team make an evidence-based decision. Dismissing a colleague's view or combining incompatible approaches is less constructive." },
    { id: "s3", category: "Teamwork and collaboration", difficulty: "Hard", prompt: "During a team meeting, you notice that a new apprentice hasn't contributed to the discussion. They appear to have prepared some useful technical notes but haven't had an opportunity to share them.", options: { A: "Invite them to share their thoughts and give them time to contribute.", B: "Continue the meeting without involving them.", C: "Speak privately afterwards to ask whether they feel comfortable contributing and whether anything is preventing them from doing so.", D: "Tell your manager that the apprentice isn't participating properly.", E: "Present their prepared notes on their behalf without asking them." }, benchmark: ["E", "D", "B", "C", "A"], feedback: "Inviting the apprentice to contribute respects their ownership and makes space for their ideas. A private conversation can also help identify any support they need." },
    { id: "s4", category: "Communication", difficulty: "Easy", prompt: "Your supervisor gives you a task but the expected outcome and deadline are not entirely clear. You need this information before you can complete the task properly.", options: { A: "Make assumptions about what is required and start working immediately.", B: "Ask your supervisor to clarify the expected outcome and deadline.", C: "Ask an experienced colleague what they think the supervisor intended.", D: "Wait until your supervisor contacts you again.", E: "Explain your understanding of the task and ask your supervisor to confirm the requirements and priorities." }, benchmark: ["D", "A", "C", "B", "E"], feedback: "Explaining your understanding and confirming requirements and priorities reduces the risk of rework. Asking direct clarification is also constructive." },
    { id: "s5", category: "Communication", difficulty: "Medium", prompt: "You've sent a report to your supervisor and subsequently discover that one of the figures contains an error. The report has already been shared with other members of the team.", options: { A: "Quietly change your own copy of the report without informing anyone.", B: "Inform your supervisor promptly and explain that a correction is needed.", C: "Wait to see whether anyone notices the error.", D: "Blame the person who originally provided the incorrect information.", E: "Establish who received the report, prepare the correction and notify your supervisor and the relevant recipients." }, benchmark: ["D", "C", "A", "B", "E"], feedback: "The best response corrects the information and makes sure everyone who received the inaccurate report is notified. Prompt, transparent communication matters." },
    { id: "s6", category: "Communication", difficulty: "Hard", prompt: "A customer contacts you because an online service is unavailable. You know there is an ongoing technical issue, but its precise cause has not yet been confirmed.", options: { A: "Guess what caused the outage to reassure the customer.", B: "Explain what is currently known, make clear what has not been confirmed and provide an expected time for another update.", C: "Transfer the customer to another department without explaining the situation.", D: "Check the approved incident information, contact the responsible technical team and return with verified information.", E: "Tell the customer you don't know and end the conversation." }, benchmark: ["A", "C", "E", "B", "D"], feedback: "Checking approved information and returning with verified details is strongest. It is also important to communicate honestly about what is known and when the customer can expect another update." },
    { id: "s7", category: "Prioritisation and time management", difficulty: "Easy", prompt: "You've been working on an existing task when your manager gives you another request marked as urgent. You are unsure whether the new request should take priority over your current deadline.", options: { A: "Immediately abandon your existing task and begin the new one without checking its requirements.", B: "Ask your manager to clarify the urgency and agree which task should take priority.", C: "Ignore the new request until you've completely finished your current work.", D: "Ask another junior colleague to decide which task you should complete.", E: "Explain your existing commitments and suggest an order based on the urgency and impact of each task." }, benchmark: ["C", "A", "D", "B", "E"], feedback: "Explaining existing commitments and proposing an order based on urgency and impact helps the manager make an informed decision." },
    { id: "s8", category: "Prioritisation and time management", difficulty: "Medium", prompt: "You have an important report due today. Your manager then asks you to complete another substantial task by the end of the same day. You know realistically that you cannot complete both to the required standard.", options: { A: "Agree to both tasks and hope you can finish everything, even though you are unsure.", B: "Explain your current workload and ask your manager which task should take priority.", C: "Pass one of the tasks to a colleague without discussing it with your manager.", D: "Refuse the new task without explaining your existing commitments.", E: "Suggest a revised deadline or adjusted scope so both tasks can be completed appropriately." }, benchmark: ["C", "A", "D", "B", "E"], feedback: "Openly discussing capacity and suggesting a realistic deadline or scope supports quality work and clear expectations." },
    { id: "s9", category: "Prioritisation and time management", difficulty: "Hard", prompt: "You're working in an IT support team. Several requests arrive at once: a company-wide service outage, an employee unable to log in, a routine software installation and a report due to your manager that afternoon.", options: { A: "Handle all the requests strictly in the order they arrived.", B: "Follow the major-incident procedure for the service outage and notify the relevant technical lead.", C: "Complete the software installation first because it is likely to be quick.", D: "Focus entirely on your report and leave the support requests for someone else.", E: "Assess the impact of each request, prioritise the outage and communicate how your existing deadline will be affected." }, benchmark: ["D", "C", "A", "B", "E"], feedback: "Prioritising by impact and following the major-incident process protects the wider organisation. Communication about the effect on other commitments is also important." },
    { id: "s10", category: "Problem-solving and initiative", difficulty: "Easy", prompt: "You're preparing a software demonstration for your team when you discover that one of the main features isn't working consistently.", options: { A: "Immediately change several parts of the code without reproducing or testing the problem.", B: "Reproduce the error, inspect the relevant information and test a targeted fix.", C: "Ask another teammate to take over without explaining what you've discovered.", D: "Hide the issue and hope it doesn't occur during the demonstration.", E: "Inform the team about the problem and its potential impact while investigating a solution." }, benchmark: ["D", "A", "C", "E", "B"], feedback: "Reproducing the issue and testing a focused fix is a methodical approach. Keeping the team informed about a possible demonstration impact is also responsible." },
    { id: "s11", category: "Problem-solving and initiative", difficulty: "Medium", prompt: "You've been assigned a programming task but have encountered an error that you cannot resolve. You've tried several approaches, but the deadline is approaching.", options: { A: "Continue repeating the same unsuccessful approach without updating anyone.", B: "Review the documentation, reproduce the issue and try to isolate its cause.", C: "Ask an experienced colleague for guidance, explaining the error and what you've already attempted.", D: "Copy a solution from an unfamiliar website without understanding or testing it.", E: "Abandon the problem and submit incomplete work without explaining the situation." }, benchmark: ["D", "A", "E", "B", "C"], feedback: "A focused attempt to isolate the issue followed by a clear request for guidance is a strong learning and problem-solving response." },
    { id: "s12", category: "Problem-solving and initiative", difficulty: "Hard", prompt: "Your team notices that a reporting system occasionally produces inconsistent data. The problem has occurred several times, but its cause is unclear and the reports are used by other departments.", options: { A: "Manually overwrite the inconsistent records so the reports appear correct.", B: "Ignore the issue because it doesn't happen every time.", C: "Preserve relevant evidence, document the issue and escalate it to the appropriate data owner.", D: "Investigate the available logs within your authorised access and attempt to reproduce the problem.", E: "Tell other departments that the issue has been resolved before confirming this." }, benchmark: ["E", "A", "B", "C", "D"], feedback: "Investigating within authorised access, preserving evidence and documenting the problem supports a reliable resolution. Do not alter records or claim an issue is fixed without evidence." },
    { id: "s13", category: "Professionalism and integrity", difficulty: "Hard", prompt: "You accidentally send a confidential company document to an external recipient. You realise the mistake shortly afterwards.", options: { A: "Attempt to recall the email and assume the issue has been resolved.", B: "Inform your manager or security contact immediately and follow the incident procedure.", C: "Ask the recipient to delete the document but deliberately avoid telling anyone internally.", D: "Wait to see whether the recipient opens the document before taking action.", E: "Record what was sent, who received it and when, then report the incident through the approved channel." }, benchmark: ["C", "D", "A", "B", "E"], feedback: "Prompt reporting through the approved process and preserving the details allows the organisation to respond appropriately. A recall request alone does not guarantee the information is contained." },
    { id: "s14", category: "Professionalism and integrity", difficulty: "Easy", prompt: "During a team meeting, a colleague presents analysis that you prepared and doesn't acknowledge your contribution. This is the first time it has happened.", options: { A: "Publicly accuse the colleague of stealing your work.", B: "Speak privately with the colleague to clarify the situation and explain your contribution.", C: "Say nothing and hope someone eventually notices your work.", D: "Calmly clarify your contribution when appropriate, without making the discussion personal.", E: "Immediately report the colleague to your manager without first discussing it with them." }, benchmark: ["A", "E", "C", "D", "B"], feedback: "A calm, proportionate conversation is a constructive first response, particularly when this is the first occurrence. Keep the focus on clarifying contributions rather than making personal accusations." },
    { id: "s15", category: "Professionalism and integrity", difficulty: "Medium", prompt: "A colleague asks to use your system login because they cannot access their own account and need to complete an urgent task. Company policy prohibits sharing credentials.", options: { A: "Share your password because the task is urgent.", B: "Explain the security policy and help them obtain access through the approved process.", C: "Allow them to use your account as long as they only view information.", D: "Refuse, and if the request continues, raise the issue through the appropriate security channel.", E: "Ask another colleague to log in on their behalf instead." }, benchmark: ["A", "C", "E", "D", "B"], feedback: "Do not share credentials. Explain the policy and help the colleague regain access using the approved process." }
  ];

  const CODING_CHALLENGES = [
    { id: "two-sum", title: "Two Sum", source: "LeetCode #1", difficulty: "Easy", skills: "Arrays · Searching · Hash maps", target: "O(n²) accepted; O(n) preferred", prompt: "Given an array of integers and a target value, return the indices of two different elements whose values add up to the target. Exactly one valid solution exists, and an element cannot be used twice. Return the two indices in either order.", examples: [{ input: "nums = [2, 7, 11, 15], target = 9", output: "[0, 1]" }, { input: "nums = [3, 2, 4], target = 6", output: "[1, 2]" }, { input: "nums = [3, 3], target = 6", output: "[0, 1]" }], constraints: "Array length: 2–10,000. Values and target: −1,000,000,000 to 1,000,000,000.", starter: { "Python": "def two_sum(nums, target):\n    # Return the two indices.\n    pass\n", "JavaScript": "function twoSum(nums, target) {\n  // Return the two indices.\n}\n", "Java": "class Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // Return the two indices.\n        return new int[]{};\n    }\n}\n", "C++": "#include <vector>\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // Return the two indices.\n        return {};\n    }\n};\n", "C#": "public class Solution {\n    public int[] TwoSum(int[] nums, int target) {\n        // Return the two indices.\n        return new int[] {};\n    }\n}\n" } },
    { id: "add-two-numbers", title: "Add Two Numbers", source: "LeetCode #2", difficulty: "Medium", skills: "Linked lists · Arithmetic · Carry handling", target: "O(m+n)", prompt: "Two linked lists represent non-negative integers. Each node contains one digit, and the digits are stored in reverse order. Return a new linked list representing their sum, also in reverse order. Use the supplied ListNode structure rather than converting the complete lists into one integer.", examples: [{ input: "first = [2, 4, 3], second = [5, 6, 4]", output: "[7, 0, 8]  (342 + 465 = 807)" }, { input: "first = [0], second = [0]", output: "[0]" }, { input: "first = [9,9,9,9,9,9,9], second = [9,9,9,9]", output: "[8,9,9,9,0,0,0,1]" }], constraints: "Each list contains 1–100 nodes. Each node contains a digit from 0 to 9. Numbers have no leading zero except zero itself.", starter: { "Python": "# ListNode is supplied by the assessment runner.\nclass Solution:\n    def addTwoNumbers(self, l1, l2):\n        # Return a new ListNode.\n        pass\n", "JavaScript": "// ListNode is supplied by the assessment runner.\nvar addTwoNumbers = function(l1, l2) {\n  // Return a new ListNode.\n};\n", "Java": "// ListNode is supplied by the assessment runner.\nclass Solution {\n    public ListNode addTwoNumbers(ListNode l1, ListNode l2) {\n        // Return a new ListNode.\n        return null;\n    }\n}\n", "C++": "// ListNode is supplied by the assessment runner.\nclass Solution {\npublic:\n    ListNode* addTwoNumbers(ListNode* l1, ListNode* l2) {\n        // Return a new ListNode.\n        return nullptr;\n    }\n};\n", "C#": "// ListNode is supplied by the assessment runner.\npublic class Solution {\n    public ListNode AddTwoNumbers(ListNode l1, ListNode l2) {\n        // Return a new ListNode.\n        return null;\n    }\n}\n" } },
    { id: "longest-substring", title: "Longest Substring Without Repeating Characters", source: "LeetCode #3", difficulty: "Medium", skills: "Strings · Sliding windows · Lookup structures", target: "O(n)", prompt: "Given a string, return the length of its longest continuous substring that contains no repeated characters. A substring must contain consecutive characters; a subsequence that skips characters does not qualify.", examples: [{ input: '"abcabcbb"', output: "3" }, { input: '"bbbbb"', output: "1" }, { input: '"pwwkew"', output: "3" }], constraints: "String length: 0–100,000. The runner must define consistent handling of spaces, digits, symbols and character indexing across languages.", starter: { "Python": "class Solution:\n    def lengthOfLongestSubstring(self, s):\n        # Return the maximum length.\n        pass\n", "JavaScript": "var lengthOfLongestSubstring = function(s) {\n  // Return the maximum length.\n};\n", "Java": "class Solution {\n    public int lengthOfLongestSubstring(String s) {\n        // Return the maximum length.\n        return 0;\n    }\n}\n", "C++": "class Solution {\npublic:\n    int lengthOfLongestSubstring(string s) {\n        // Return the maximum length.\n        return 0;\n    }\n};\n", "C#": "public class Solution {\n    public int LengthOfLongestSubstring(string s) {\n        // Return the maximum length.\n        return 0;\n    }\n}\n" } }
  ];

  const STATIC_LEADERBOARD = [
    { name: "Alex Morgan", score: 456, label: "Demo user" },
    { name: "Jordan Lee", score: 438, label: "Demo user" },
    { name: "Taylor Smith", score: 421, label: "Demo user" },
    { name: "Sam Wilson", score: 405, label: "Demo user" },
    { name: "Jamie Parker", score: 389, label: "Demo user" }
  ];

  let sessionData = readSessionData();
  let root;
  let currentView = "dashboard";
  let selectedCategory = null;
  let selectedMode = "exam";
  let currentAttempt = null;
  let timerHandle = null;
  let codeEditor = "";
  let dragSourceIndex = null;

  function readSessionData() {
    const empty = { attempts: [], visitorName: "", visitorSubmitted: false };
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      if (!stored) return empty;
      const parsed = JSON.parse(stored);
      return {
        attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
        visitorName: typeof parsed.visitorName === "string" ? parsed.visitorName : "",
        visitorSubmitted: Boolean(parsed.visitorSubmitted)
      };
    } catch (error) {
      return empty;
    }
  }

  function saveSessionData() {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData));
      return true;
    } catch (error) {
      console.warn("OA Prep session data could not be saved:", error);
      return false;
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  }

  function formatTime(seconds) {
    const safe = Math.max(0, Math.floor(seconds));
    const h = Math.floor(safe / 3600);
    const m = Math.floor((safe % 3600) / 60);
    const s = safe % 60;
    return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function formatDate(timestamp) {
    try { return new Date(timestamp).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }); }
    catch { return "Completed in this session"; }
  }

  function getQuestionBank(category) {
    if (category === "numerical") return NUMERICAL;
    if (category === "verbal") return VERBAL;
    if (category === "sjt") return SJT;
    return [];
  }

  function getCategoryAttempts(category) {
    return sessionData.attempts.filter(attempt => attempt.category === category && attempt.completedAt);
  }

  function getExamAttempts(category) {
    return getCategoryAttempts(category).filter(attempt => attempt.mode === "exam");
  }

  function getBestExamScore(category) {
    const scores = getExamAttempts(category).map(attempt => Number(attempt.score) || 0);
    return scores.length ? Math.max(...scores) : null;
  }

  function getBestCategoryScores() {
    const scores = {};
    CATEGORY_ORDER.forEach(category => { scores[category] = getBestExamScore(category); });
    return scores;
  }

  function getOverallBestScore() {
    const scores = getBestCategoryScores();
    if (CATEGORY_ORDER.some(category => scores[category] === null)) return null;
    return CATEGORY_ORDER.reduce((total, category) => total + scores[category], 0);
  }

  function getRecentAttempt(category) {
    const attempts = getCategoryAttempts(category).sort((a, b) => b.completedAt - a.completedAt);
    return attempts[0] || null;
  }

  function addPageAndNavigation() {
    const nav = document.getElementById("mainNav");
    const main = document.querySelector("main");
    if (!main) return false;

    try {
      if (typeof pages !== "undefined" && Array.isArray(pages) && !pages.includes("oa-prep")) pages.push("oa-prep");
    } catch (error) {
      console.warn("OA Prep could not extend the site's page list:", error);
    }

    if (nav && !nav.querySelector('[data-page="oa-prep"]')) {
      const link = document.createElement("button");
      link.type = "button";
      link.className = "nav-link";
      link.dataset.page = "oa-prep";
      link.textContent = "OA Prep";
      nav.appendChild(link);
    }

    let page = document.getElementById("page-oa-prep");
    if (!page) {
      page = document.createElement("section");
      page.className = "page oa-page";
      page.id = "page-oa-prep";
      page.setAttribute("aria-labelledby", "oa-page-title");
      main.appendChild(page);
    }
    root = page;
    return true;
  }


  function viewContainer() { return root.querySelector("#oa-view"); }

  function renderDashboard() {
    stopTimer();
    currentView = "dashboard";
    const cards = CATEGORY_ORDER.map(category => {
      const meta = CATEGORY_META[category];
      const best = getBestExamScore(category);
      const latest = getRecentAttempt(category);
      const progress = best === null ? "Not started" : `Exam best: ${best}/${meta.marks}`;
      const status = category === "coding" && !CODE_RUNNER_READY ? "Runner setup required" : (best === null ? "Ready to start" : "Personal best recorded");
      const icon = { numerical: "▦", verbal: "Aa", sjt: "◇", coding: "</>" }[category];
      return `
        <article class="oa-module-card oa-module-${category}">
          <div class="oa-card-topline"><span>MODULE ${meta.number}</span><span class="oa-card-arrow" aria-hidden="true">↗</span></div>
          <div class="oa-card-main">
            <div class="oa-card-icon" aria-hidden="true">${icon}</div>
            <div><h3>${meta.title}</h3><p>${meta.description}</p></div>
          </div>
          <div class="oa-card-meta"><span>${meta.details}</span><span>${meta.marks} MARKS</span></div>
          <div class="oa-card-footer"><div><strong>${progress}</strong><small>${latest ? `Last attempt: ${formatDate(latest.completedAt)}` : status}</small></div><button class="oa-pill-button" type="button" data-action="open-category" data-category="${category}">${category === "coding" ? "View exam" : "Start"}<span aria-hidden="true"> ↗</span></button></div>
        </article>`;
    }).join("");

    const overall = getOverallBestScore();
    viewContainer().innerHTML = `
      <header class="oa-dashboard-heading">
        <div><span class="oa-eyebrow">PROAPPRENTICE · ASSESSMENT CENTRE</span><h1 id="oa-page-title">Online Assessment Prep</h1><p>Build confidence with apprenticeship-style assessments in reasoning, judgement and coding.</p></div>
        <div class="oa-dashboard-actions"><button type="button" class="oa-quiet-button" data-action="leaderboard"><span aria-hidden="true">♛</span> Leaderboard</button></div>
      </header>
      <section class="oa-overview-strip" aria-label="Assessment overview"><div><strong>4</strong><span>Assessment areas</span></div><div><strong>48</strong><span>Questions and challenges</span></div><div><strong>480</strong><span>Total available marks</span></div><div><strong>${overall === null ? "—" : `${overall}/480`}</strong><span>Your combined exam best</span></div></section>
      <div class="oa-section-heading"><div><span class="oa-eyebrow">CHOOSE YOUR MODULE</span><h2>Your assessments</h2></div><p>Each module uses the same fixed question set for every visitor.</p></div>
      <div class="oa-module-list">${cards}</div>
      <footer class="oa-dashboard-footnote"><span class="oa-info-dot" aria-hidden="true">i</span><p>Demo note: assessment attempts and temporary leaderboard entries are stored in this browser tab session only. No account is needed.</p></footer>`;
  }

  function renderCategoryIntro(category) {
    stopTimer();
    selectedCategory = category;
    currentView = "intro";
    const meta = CATEGORY_META[category];
    if (!meta) return renderDashboard();

    if (category === "coding") return renderCodingIntro();

    const extra = category === "numerical" ? '<div class="oa-instruction-alert"><strong>Bring your own calculator.</strong><span>A physical calculator is required. No on-screen calculator is provided.</span></div>' : "";
    const modeButtons = `
      <div class="oa-mode-grid">
        <button type="button" class="oa-mode-card" data-action="choose-mode" data-mode="practice" data-category="${category}"><span class="oa-mode-icon">◷</span><strong>Practice mode</strong><small>Untimed. Complete the assessment and see your feedback afterwards.</small><span class="oa-mode-cta">Start practice ↗</span></button>
        <button type="button" class="oa-mode-card oa-mode-primary" data-action="choose-mode" data-mode="exam" data-category="${category}"><span class="oa-mode-icon">▣</span><strong>Exam mode</strong><small>Timed assessment with a 50% additional-time option.</small><span class="oa-mode-cta">Start exam ↗</span></button>
        <button type="button" class="oa-mode-card" data-action="review-category" data-category="${category}"><span class="oa-mode-icon">↻</span><strong>Review mode</strong><small>Revisit completed attempts, answers and explanations from this session.</small><span class="oa-mode-cta">Review attempts ↗</span></button>
      </div>`;

    viewContainer().innerHTML = `
      <div class="oa-subnav"><button type="button" class="oa-back-button" data-action="dashboard">← OA Prep dashboard</button><button type="button" class="oa-quiet-button" data-action="leaderboard">Leaderboard ↗</button></div>
      <header class="oa-intro-heading"><span class="oa-eyebrow">MODULE ${meta.number} · ${meta.short.toUpperCase()}</span><h1>${meta.title}</h1><p>${meta.description}</p></header>
      <section class="oa-instructions-panel"><div><strong>${meta.details}</strong><span>10 marks per question · ${meta.marks} marks available</span></div><ul><li>There are 15 fixed questions in the same order for every visitor.</li><li>Five easy, five medium and five hard questions are mixed throughout.</li><li>You can jump between question numbers and return to previous questions.</li><li>You must answer the current question before using Next. All questions are required before normal submission.</li><li>Answers and explanations are shown after submission, not during an exam.</li></ul>${extra}</section>
      <div class="oa-section-heading"><div><span class="oa-eyebrow">SELECT AN EXPERIENCE</span><h2>How would you like to take it?</h2></div></div>
      ${modeButtons}`;
  }

  function renderCodingIntro() {
    currentView = "coding-intro";
    const ready = CODE_RUNNER_READY;
    viewContainer().innerHTML = `
      <div class="oa-subnav"><button type="button" class="oa-back-button" data-action="dashboard">← OA Prep dashboard</button><button type="button" class="oa-quiet-button" data-action="leaderboard">Leaderboard ↗</button></div>
      <header class="oa-intro-heading"><span class="oa-eyebrow">MODULE 04 · PROGRAMMING ASSESSMENT</span><h1>Coding Preparation</h1><p>Three programming challenges inspired by the first three LeetCode problems.</p></header>
      <section class="oa-instructions-panel"><div><strong>60 minutes combined · 30 marks total</strong><span>20 minutes is an indicative guide per challenge, not a separate timer.</span></div><ul><li>Choose one programming language before starting. You must use it for all three challenges.</li><li>Move freely between challenges and allocate your time as you choose.</li><li>Run visible sample tests during the exam. Hidden tests are reserved for final evaluation.</li><li>Each challenge is marked out of 10 for correctness, edge cases, efficiency and code quality.</li><li>Coding has no Practice Mode. It starts directly as an exam.</li></ul><div class="oa-language-list"><strong>Available languages</strong>${LANGUAGES.map(language => `<span>${escapeHtml(language)}</span>`).join("")}</div><div class="oa-code-status ${ready ? "is-ready" : "is-pending"}"><strong>${ready ? "Code runner configured" : "Secure code runner not connected"}</strong><p>${ready ? "The configured isolated runner will be used for code execution." : "The coding assessment interface and challenge briefs are prepared, but the exam cannot be started or scored until a separate isolated code execution service is connected. Student code will not be run inside the website or main backend."}</p></div></section>
      <div class="oa-challenge-preview-list">${CODING_CHALLENGES.map((challenge, index) => `<article class="oa-challenge-preview"><div><span>CHALLENGE 0${index + 1}</span><h3>${escapeHtml(challenge.title)}</h3><p>${escapeHtml(challenge.skills)} · ${escapeHtml(challenge.target)}</p></div><span class="oa-difficulty oa-difficulty-${challenge.difficulty.toLowerCase()}">${challenge.difficulty}</span></article>`).join("")}</div>
      <div class="oa-intro-actions"><button class="oa-secondary-button" data-action="coding-preview" type="button">Preview challenge briefs</button><button class="oa-pill-button" data-action="start-coding" type="button" ${ready ? "" : "disabled"}>${ready ? "Start coding exam" : "Waiting for secure runner"} ↗</button></div>`;
  }

  function renderCodingPreview() {
    currentView = "coding-preview";
    viewContainer().innerHTML = `
      <div class="oa-subnav"><button type="button" class="oa-back-button" data-action="open-category" data-category="coding">← Coding overview</button></div>
      <header class="oa-intro-heading"><span class="oa-eyebrow">CODING CHALLENGE PREVIEW</span><h1>Three challenge briefs</h1><p>The problems are fixed for all visitors. The editor and scoring service are a separate integration step.</p></header>
      <div class="oa-challenge-detail-list">${CODING_CHALLENGES.map((challenge, index) => `
        <article class="oa-glass-panel oa-challenge-detail"><div class="oa-challenge-title-row"><div><span class="oa-eyebrow">CHALLENGE 0${index + 1} · ${escapeHtml(challenge.source)}</span><h2>${escapeHtml(challenge.title)}</h2></div><span class="oa-difficulty oa-difficulty-${challenge.difficulty.toLowerCase()}">${challenge.difficulty}</span></div>
        <p>${escapeHtml(challenge.prompt)}</p><div class="oa-code-meta"><span>${escapeHtml(challenge.skills)}</span><span>Target: ${escapeHtml(challenge.target)}</span></div>
        <h3>Examples</h3>${challenge.examples.map(ex => `<div class="oa-example"><span>Input</span><code>${escapeHtml(ex.input)}</code><span>Expected output</span><code>${escapeHtml(ex.output)}</code></div>`).join("")}
        <p class="oa-muted"><strong>Constraints:</strong> ${escapeHtml(challenge.constraints)}</p>
        <details class="oa-starter-details"><summary>View starter code examples</summary><label for="oa-starter-${challenge.id}">Python starter template</label><pre id="oa-starter-${challenge.id}"><code>${escapeHtml(challenge.starter.Python)}</code></pre></details>
        </article>`).join("")}</div>`;
  }

  function renderReviewList(category) {
    stopTimer();
    selectedCategory = category;
    currentView = "review-list";
    const attempts = getCategoryAttempts(category).sort((a, b) => b.completedAt - a.completedAt);
    const meta = CATEGORY_META[category];
    viewContainer().innerHTML = `
      <div class="oa-subnav"><button type="button" class="oa-back-button" data-action="open-category" data-category="${category}">← ${meta.title}</button></div>
      <header class="oa-intro-heading"><span class="oa-eyebrow">REVIEW MODE</span><h1>Your ${meta.short} attempts</h1><p>Review completed attempts saved in this browser tab session.</p></header>
      ${attempts.length ? `<div class="oa-review-list">${attempts.map(attempt => `<button class="oa-review-attempt" type="button" data-action="review-attempt" data-attempt-id="${escapeHtml(attempt.id)}"><span><strong>${escapeHtml(attempt.mode === "exam" ? "Exam attempt" : "Practice attempt")}</strong><small>${formatDate(attempt.completedAt)}</small></span><span class="oa-review-score">${attempt.score}/${meta.marks}<small>${Math.round(attempt.score / meta.marks * 100)}%</small></span><span aria-hidden="true">↗</span></button>`).join("")}</div>` : `<div class="oa-empty-state"><span aria-hidden="true">↻</span><h2>No completed attempts yet</h2><p>Complete a Practice or Exam attempt in this session and it will appear here.</p><button class="oa-pill-button" type="button" data-action="open-category" data-category="${category}">Back to assessment ↗</button></div>`}`;
  }

  function renderInstructionsForMode(category, mode) {
    selectedCategory = category;
    selectedMode = mode;
    currentView = "mode-intro";
    const meta = CATEGORY_META[category];
    const isExam = mode === "exam";
    viewContainer().innerHTML = `
      <div class="oa-subnav"><button type="button" class="oa-back-button" data-action="open-category" data-category="${category}">← Back to ${meta.short}</button></div>
      <header class="oa-intro-heading"><span class="oa-eyebrow">${mode.toUpperCase()} MODE · MODULE ${meta.number}</span><h1>${isExam ? "Before you begin" : "Practice at your own pace"}</h1><p>${isExam ? "Check the assessment instructions and choose your time allowance." : "Practice is untimed. You will see your answers and explanations after submitting all questions."}</p></header>
      <section class="oa-instructions-panel"><div><strong>${isExam ? `${meta.time / 60} minute standard time` : "Untimed practice"}</strong><span>${meta.marks} marks available · 10 marks per question</span></div><ul><li>There are 15 questions in a fixed order.</li><li>Use the question navigator to jump between questions.</li><li>You must answer all questions before normal submission.</li><li>Feedback and explanations appear after submission.</li>${category === "numerical" ? "<li>A physical calculator is required. Please have your own calculator ready.</li>" : ""}</ul>
      ${isExam ? `<fieldset class="oa-extra-time"><legend>Would you benefit from 50% additional time?</legend><label><input type="radio" name="oa-extra-time" value="standard" checked><span><strong>Standard time</strong><small>${formatTime(meta.time)}</small></span></label><label><input type="radio" name="oa-extra-time" value="extended"><span><strong>50% additional time</strong><small>${formatTime(meta.extraTime)}</small></span></label><p>You do not need to provide a reason.</p></fieldset>` : ""}</section>
      <div class="oa-intro-actions"><button class="oa-secondary-button" type="button" data-action="open-category" data-category="${category}">Back</button><button class="oa-pill-button" type="button" data-action="begin-assessment" data-category="${category}" data-mode="${mode}">Begin ${isExam ? "exam" : "practice"} ↗</button></div>`;
  }

  function startAssessment(category, mode, extraTime) {
    const questions = getQuestionBank(category);
    if (!questions.length) return;
    selectedCategory = category;
    selectedMode = mode;
    const meta = CATEGORY_META[category];
    const duration = mode === "exam" ? (extraTime ? meta.extraTime : meta.time) : null;
    currentAttempt = {
      id: `oa-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      category,
      mode,
      startedAt: Date.now(),
      durationSeconds: duration,
      endAt: duration ? Date.now() + duration * 1000 : null,
      extraTime: Boolean(extraTime),
      currentIndex: 0,
      answers: {},
      flagged: [],
      autoSubmitted: false
    };
    renderAssessment();
    if (duration) startTimer();
  }

  function startTimer() {
    stopTimer();
    updateTimerDisplay();
    timerHandle = window.setInterval(() => {
      if (!currentAttempt || !currentAttempt.endAt) return;
      const remaining = Math.max(0, Math.ceil((currentAttempt.endAt - Date.now()) / 1000));
      updateTimerDisplay(remaining);
      if ([300, 60, 10].includes(remaining)) announce(`There are ${formatTime(remaining)} remaining.`);
      if (remaining <= 0) {
        stopTimer();
        currentAttempt.autoSubmitted = true;
        submitAttempt(true);
      }
    }, 1000);
  }

  function stopTimer() {
    if (timerHandle) window.clearInterval(timerHandle);
    timerHandle = null;
  }

  function updateTimerDisplay(value) {
    const timer = root?.querySelector("#oa-timer");
    if (!timer || !currentAttempt?.endAt) return;
    const remaining = value ?? Math.max(0, Math.ceil((currentAttempt.endAt - Date.now()) / 1000));
    timer.textContent = formatTime(remaining);
    timer.classList.toggle("is-low", remaining <= 60);
    timer.setAttribute("aria-label", `${formatTime(remaining)} remaining`);
  }

  function announce(message) {
    const live = root?.querySelector("#oa-live-status");
    if (live) live.textContent = message;
  }

  function currentQuestion() {
    if (!currentAttempt) return null;
    return getQuestionBank(currentAttempt.category)[currentAttempt.currentIndex];
  }

  function isQuestionAnswered(question, answer) {
    if (answer === undefined || answer === null || answer === "") return false;
    if (question.type === "number") return Number.isFinite(parseNumeric(answer));
    if (currentAttempt?.category === "sjt") {
      return Array.isArray(answer) && answer.length === 5 && new Set(answer).size === 5;
    }
    if (Array.isArray(question.options)) return typeof answer === "string" && answer.length > 0;
    return typeof answer === "string" && answer.length > 0;
  }

  function parseNumeric(value) {
    if (typeof value === "number") return value;
    const cleaned = String(value).replace(/[£,$\s]/g, "").replace(/,/g, "");
    if (!cleaned || !/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(cleaned)) return NaN;
    return Number(cleaned);
  }

  function isAttemptComplete() {
    if (!currentAttempt) return false;
    const questions = getQuestionBank(currentAttempt.category);
    return questions.every((question, index) => isQuestionAnswered(question, currentAttempt.answers[index]));
  }

  function answeredCount() {
    if (!currentAttempt) return 0;
    const questions = getQuestionBank(currentAttempt.category);
    return questions.reduce((total, question, index) => total + (isQuestionAnswered(question, currentAttempt.answers[index]) ? 1 : 0), 0);
  }

  function renderAssessment() {
    currentView = "assessment";
    const questions = getQuestionBank(currentAttempt.category);
    const meta = CATEGORY_META[currentAttempt.category];
    const question = questions[currentAttempt.currentIndex];
    const answer = currentAttempt.answers[currentAttempt.currentIndex];
    const total = questions.length;
    const isSJT = currentAttempt.category === "sjt";
    const questionLabel = currentAttempt.category === "sjt" ? "Scenario" : "Question";
    const content = isSJT ? renderSJTAnswer(question, answer) : renderStandardAnswer(question, answer);
    const nav = questions.map((q, index) => {
      const done = isQuestionAnswered(q, currentAttempt.answers[index]);
      const flagged = currentAttempt.flagged.includes(index);
      const classes = ["oa-question-number", index === currentAttempt.currentIndex ? "is-current" : "", done ? "is-answered" : "", flagged ? "is-flagged" : ""].filter(Boolean).join(" ");
      const label = `${questionLabel} ${index + 1}, ${done ? "answered" : "unanswered"}${flagged ? ", flagged for review" : ""}`;
      return `<button type="button" class="${classes}" data-action="jump-question" data-index="${index}" aria-label="${label}" aria-current="${index === currentAttempt.currentIndex ? "step" : "false"}">${index + 1}${flagged ? '<span aria-hidden="true">◆</span>' : ""}</button>`;
    }).join("");
    const answered = answeredCount();
    const previousDisabled = currentAttempt.currentIndex === 0 ? "disabled" : "";
    const isLast = currentAttempt.currentIndex === total - 1;
    const passage = question.passage !== undefined ? `<aside class="oa-passage-panel"><span class="oa-eyebrow">READ THE PASSAGE</span><h3>${VERBAL_PASSAGES[question.passage].title}</h3><p>${VERBAL_PASSAGES[question.passage].text}</p></aside>` : "";

    viewContainer().innerHTML = `
      <div class="oa-assessment-topbar"><div><button class="oa-back-button" type="button" data-action="leave-assessment">← Exit assessment</button><span class="oa-assessment-title">${meta.title} <small>${currentAttempt.mode === "exam" ? "EXAM" : "PRACTICE"}</small></span></div>${currentAttempt.endAt ? `<div class="oa-timer-wrap"><span>TIME REMAINING</span><strong id="oa-timer">${formatTime(Math.max(0, Math.ceil((currentAttempt.endAt - Date.now()) / 1000)))}</strong></div>` : `<div class="oa-timer-wrap"><span>MODE</span><strong>Untimed practice</strong></div>`}</div>
      <div class="oa-assessment-progress"><div><span>${questionLabel} ${currentAttempt.currentIndex + 1} of ${total}</span><span>${answered}/${total} answered</span></div><div class="oa-progress-track"><span style="width:${answered / total * 100}%"></span></div></div>
      <div class="oa-assessment-layout"><section class="oa-question-area"><div class="oa-question-meta"><span class="oa-eyebrow">${escapeHtml(question.topic || question.category || meta.short.toUpperCase())}</span><span class="oa-difficulty oa-difficulty-${question.difficulty.toLowerCase()}">${question.difficulty}</span></div>${passage}<h1 class="oa-question-heading">${questionLabel} ${currentAttempt.currentIndex + 1}</h1><p class="oa-question-prompt">${escapeHtml(question.prompt)}</p>${content}<div class="oa-question-feedback" id="oa-question-feedback" role="status" aria-live="polite"></div><div class="oa-question-actions"><button class="oa-secondary-button" type="button" data-action="previous-question" ${previousDisabled}>← Previous</button><button class="oa-flag-button ${currentAttempt.flagged.includes(currentAttempt.currentIndex) ? "is-flagged" : ""}" type="button" data-action="toggle-flag">${currentAttempt.flagged.includes(currentAttempt.currentIndex) ? "◆ Flagged" : "◇ Flag for review"}</button>${isLast ? `<button class="oa-pill-button" type="button" data-action="confirm-submit">Submit assessment ↗</button>` : `<button class="oa-pill-button" type="button" data-action="next-question">Next question →</button>`}</div></section>
      <aside class="oa-question-sidebar"><div class="oa-sidebar-heading"><strong>Question navigator</strong><span>${total} questions</span></div><div class="oa-question-grid">${nav}</div><div class="oa-legend"><span><i class="is-answered"></i>Answered</span><span><i class="is-flagged"></i>Flagged</span><span><i></i>Unanswered</span></div><p>Use the number buttons to move freely between questions. You must answer the current question before using Next.</p></aside></div>
      <div id="oa-live-status" class="oa-visually-hidden" aria-live="polite" aria-atomic="true"></div>`;
    updateTimerDisplay();
  }

  function renderStandardAnswer(question, answer) {
    if (question.type === "number") {
      return `<div class="oa-answer-block"><label class="oa-answer-label" for="oa-numeric-answer">Your numerical answer <span>(${escapeHtml(question.unit || "number")})</span></label><input id="oa-numeric-answer" class="oa-number-input" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="Enter your answer" value="${answer === undefined ? "" : escapeHtml(answer)}"><small>Enter a number only. Do not include currency symbols or units. Commas are accepted.</small></div>`;
    }
    const options = question.type === "mcq" ? question.options : [["true", "True"], ["false", "False"], ["cannot", "Cannot Say"]];
    return `<fieldset class="oa-answer-options"><legend>${question.type === "mcq" ? "Choose one answer" : "Select True, False or Cannot Say"}</legend>${options.map(([value, label]) => `<label class="oa-option ${answer === value ? "is-selected" : ""}"><input type="radio" name="oa-answer" value="${escapeHtml(value)}" ${answer === value ? "checked" : ""}><span class="oa-option-key">${question.type === "mcq" ? value : label === "Cannot Say" ? "?" : label.charAt(0)}</span><span>${escapeHtml(label)}</span></label>`).join("")}</fieldset>`;
  }

  function renderSJTAnswer(question, answer) {
    const hasRanking = Array.isArray(answer) && answer.length === 5;
    const order = hasRanking ? answer : Object.keys(question.options);
    return `<div class="oa-sjt-instructions"><strong>Rank all five responses.</strong><span>1 = Least likely · 5 = Most likely</span></div><ol class="oa-ranking-list ${hasRanking ? "has-ranking" : ""}" aria-label="Rank responses from least likely to most likely">${order.map((letter, index) => `<li class="oa-ranking-item" draggable="true" data-rank-index="${index}" data-option="${letter}"><span class="oa-rank-number">${index + 1}</span><span class="oa-rank-text"><strong>Option ${letter}</strong>${escapeHtml(question.options[letter])}</span><span class="oa-rank-controls"><button type="button" data-action="move-rank" data-direction="up" data-index="${index}" aria-label="Move option ${letter} up" ${index === 0 ? "disabled" : ""}>↑</button><button type="button" data-action="move-rank" data-direction="down" data-index="${index}" aria-label="Move option ${letter} down" ${index === 4 ? "disabled" : ""}>↓</button></span></li>`).join("")}</ol><p class="oa-sjt-note">Use the arrow buttons or drag the options to change their order. Your ranking is recorded when you move an option.</p>`;
  }

  function recordAnswer(index, value) {
    if (!currentAttempt) return;
    currentAttempt.answers[index] = value;
    const feedback = root.querySelector("#oa-question-feedback");
    if (feedback) feedback.textContent = "Answer saved for this question.";
    root.querySelectorAll(".oa-option").forEach(label => {
      const input = label.querySelector("input");
      label.classList.toggle("is-selected", Boolean(input && input.checked));
    });
    const count = root.querySelector(".oa-assessment-progress > div > span:last-child");
    if (count) count.textContent = `${answeredCount()}/${getQuestionBank(currentAttempt.category).length} answered`;
    root.querySelectorAll(".oa-question-number").forEach((button, i) => {
      const question = getQuestionBank(currentAttempt.category)[i];
      button.classList.toggle("is-answered", isQuestionAnswered(question, currentAttempt.answers[i]));
    });
    const bar = root.querySelector(".oa-progress-track > span");
    if (bar) bar.style.width = `${answeredCount() / getQuestionBank(currentAttempt.category).length * 100}%`;
  }

  function validateCurrentAnswer() {
    const question = currentQuestion();
    const answer = currentAttempt.answers[currentAttempt.currentIndex];
    if (isQuestionAnswered(question, answer)) return true;
    const feedback = root.querySelector("#oa-question-feedback");
    if (feedback) feedback.textContent = question.type === "number" ? "Please enter a valid numerical answer before continuing." : (currentAttempt.category === "sjt" ? "Please rank all five responses before continuing." : "Please select an answer before continuing.");
    const field = root.querySelector("#oa-numeric-answer, input[name='oa-answer']");
    if (field) field.focus();
    announce("An answer is required before moving to the next question.");
    return false;
  }

  function moveQuestion(delta) {
    if (!validateCurrentAnswer()) return;
    const questions = getQuestionBank(currentAttempt.category);
    const next = currentAttempt.currentIndex + delta;
    if (next < 0 || next >= questions.length) return;
    currentAttempt.currentIndex = next;
    renderAssessment();
  }

  function jumpQuestion(index) {
    const questions = getQuestionBank(currentAttempt.category);
    if (index < 0 || index >= questions.length) return;
    currentAttempt.currentIndex = index;
    renderAssessment();
  }

  function showSubmissionConfirmation() {
    if (!currentAttempt) return;
    const questions = getQuestionBank(currentAttempt.category);
    const missing = questions.map((question, index) => ({ question, index })).filter(item => !isQuestionAnswered(item.question, currentAttempt.answers[item.index]));
    if (missing.length) {
      currentAttempt.currentIndex = missing[0].index;
      renderAssessment();
      const feedback = root.querySelector("#oa-question-feedback");
      if (feedback) feedback.textContent = `${missing.length} question(s) still need an answer. Complete every question before submitting.`;
      announce(`${missing.length} questions remain unanswered.`);
      return;
    }
    currentView = "confirm-submit";
    viewContainer().innerHTML = `
      <div class="oa-subnav"><button type="button" class="oa-back-button" data-action="return-assessment">← Return to assessment</button></div>
      <div class="oa-confirm-panel"><span class="oa-confirm-icon">✓</span><span class="oa-eyebrow">READY TO SUBMIT</span><h1>Review your assessment</h1><p>You have answered all ${questions.length} questions. Once submitted, your answers will be marked and cannot be changed in this attempt.</p><div class="oa-confirm-summary"><div><strong>${questions.length}/${questions.length}</strong><span>Answered</span></div><div><strong>${currentAttempt.flagged.length}</strong><span>Flagged for review</span></div><div><strong>${currentAttempt.mode === "exam" ? formatTime(Math.max(0, Math.ceil((currentAttempt.endAt - Date.now()) / 1000))) : "Untimed"}</strong><span>Time remaining</span></div></div><div class="oa-intro-actions"><button type="button" class="oa-secondary-button" data-action="return-assessment">Review answers</button><button type="button" class="oa-pill-button" data-action="submit-final">Confirm submission ↗</button></div></div>`;
  }

  function scoreAttempt(attempt) {
    if (attempt.category === "numerical") {
      return NUMERICAL.reduce((score, question, index) => {
        const answer = attempt.answers[index];
        if (!isQuestionAnswered(question, answer)) return score;
        if (question.type === "mcq") return score + (answer === question.answer ? 10 : 0);
        const numeric = parseNumeric(answer);
        return score + (Number.isFinite(numeric) && Math.abs(numeric - question.answer) <= (question.tolerance || 0) ? 10 : 0);
      }, 0);
    }
    if (attempt.category === "verbal") {
      return VERBAL.reduce((score, question, index) => score + (attempt.answers[index] === question.answer ? 10 : 0), 0);
    }
    if (attempt.category === "sjt") {
      return SJT.reduce((score, question, index) => {
        const order = attempt.answers[index];
        if (!Array.isArray(order) || order.length !== 5) return score;
        let correctPairs = 0;
        for (let i = 0; i < order.length; i++) {
          for (let j = i + 1; j < order.length; j++) {
            const benchmarkI = question.benchmark.indexOf(order[i]);
            const benchmarkJ = question.benchmark.indexOf(order[j]);
            if (benchmarkI < benchmarkJ) correctPairs++;
          }
        }
        return score + correctPairs;
      }, 0);
    }
    return 0;
  }

  function submitAttempt(autoSubmitted) {
    if (!currentAttempt) return;
    stopTimer();
    currentAttempt.completedAt = Date.now();
    currentAttempt.autoSubmitted = Boolean(autoSubmitted);
    currentAttempt.score = scoreAttempt(currentAttempt);
    currentAttempt.maxScore = CATEGORY_META[currentAttempt.category].marks;
    currentAttempt.elapsedSeconds = Math.max(0, Math.round((currentAttempt.completedAt - currentAttempt.startedAt) / 1000));
    sessionData.attempts.push({
      id: currentAttempt.id,
      category: currentAttempt.category,
      mode: currentAttempt.mode,
      startedAt: currentAttempt.startedAt,
      completedAt: currentAttempt.completedAt,
      durationSeconds: currentAttempt.durationSeconds,
      elapsedSeconds: currentAttempt.elapsedSeconds,
      extraTime: currentAttempt.extraTime,
      autoSubmitted: currentAttempt.autoSubmitted,
      score: currentAttempt.score,
      maxScore: currentAttempt.maxScore,
      answers: currentAttempt.answers
    });
    saveSessionData();
    renderResults(currentAttempt);
  }

  function renderResults(attempt) {
    currentView = "results";
    const meta = CATEGORY_META[attempt.category];
    const questions = getQuestionBank(attempt.category);
    const percentage = Math.round(attempt.score / attempt.maxScore * 100);
    const correctCount = attempt.category === "sjt" ? null : questions.filter((question, index) => {
      if (attempt.category === "numerical" && question.type === "number") {
        const n = parseNumeric(attempt.answers[index]);
        return Number.isFinite(n) && Math.abs(n - question.answer) <= (question.tolerance || 0);
      }
      return attempt.answers[index] === (question.answer || undefined);
    }).length;
    const best = attempt.mode === "exam" ? getBestExamScore(attempt.category) : null;
    const reviewCards = questions.map((question, index) => renderResultQuestion(attempt, question, index)).join("");
    viewContainer().innerHTML = `
      <div class="oa-subnav"><button type="button" class="oa-back-button" data-action="dashboard">← OA Prep dashboard</button><button type="button" class="oa-quiet-button" data-action="leaderboard">Leaderboard ↗</button></div>
      <header class="oa-intro-heading"><span class="oa-eyebrow">ASSESSMENT COMPLETE · ${attempt.mode.toUpperCase()}</span><h1>Your results</h1><p>${meta.title}${attempt.autoSubmitted ? " · Automatically submitted when time expired" : " · Submitted successfully"}</p></header>
      <section class="oa-result-hero"><div class="oa-result-score"><strong>${attempt.score}</strong><span>out of ${attempt.maxScore}</span></div><div class="oa-result-details"><span class="oa-eyebrow">YOUR SCORE</span><h2>${percentage}%</h2><p>${correctCount === null ? "Pairwise ranking score" : `${correctCount} of ${questions.length} questions correct`}</p><p>Time taken: ${formatTime(attempt.elapsedSeconds)}</p>${attempt.extraTime ? '<span class="oa-result-tag">50% additional time used</span>' : ""}${best !== null ? `<p>Current exam best: <strong>${best}/${meta.marks}</strong></p>` : ""}</div></section>
      <div class="oa-section-heading"><div><span class="oa-eyebrow">LEARN FROM YOUR ANSWERS</span><h2>Answer review</h2></div><p>Correct answers and explanations are shown below.</p></div>
      <div class="oa-results-list">${reviewCards}</div>
      <div class="oa-intro-actions"><button type="button" class="oa-secondary-button" data-action="open-category" data-category="${attempt.category}">Try again</button><button type="button" class="oa-pill-button" data-action="dashboard">Back to OA Prep ↗</button></div>`;
  }

  function getCorrectAnswerLabel(question, category) {
    if (category === "numerical") {
      if (question.type === "mcq") return question.options.find(option => option[0] === question.answer)?.[1] || question.answer;
      return String(question.answer);
    }
    if (category === "verbal") return ({ true: "True", false: "False", cannot: "Cannot Say" })[question.answer];
    return question.benchmark.map((letter, index) => `${index + 1}. ${letter}`).join(" → ");
  }

  function getUserAnswerLabel(question, category, answer) {
    if (answer === undefined || answer === null || answer === "") return "No answer submitted";
    if (category === "numerical" && question.type === "mcq") return question.options.find(option => option[0] === answer)?.[1] || answer;
    if (category === "verbal") return ({ true: "True", false: "False", cannot: "Cannot Say" })[answer] || answer;
    if (category === "sjt") return Array.isArray(answer) ? answer.map((letter, index) => `${index + 1}. ${letter}`).join(" → ") : "Not ranked";
    return String(answer);
  }

  function isAnswerCorrectForReview(attempt, question, index) {
    const answer = attempt.answers[index];
    if (attempt.category === "numerical") {
      if (question.type === "mcq") return answer === question.answer;
      const value = parseNumeric(answer);
      return Number.isFinite(value) && Math.abs(value - question.answer) <= (question.tolerance || 0);
    }
    if (attempt.category === "verbal") return answer === question.answer;
    if (attempt.category === "sjt") return Array.isArray(answer) && answer.length === 5 && scoreAttempt({ ...attempt, answers: { [index]: answer } }) >= 10;
    return false;
  }

  function renderResultQuestion(attempt, question, index) {
    const correct = isAnswerCorrectForReview(attempt, question, index);
    const answer = attempt.answers[index];
    let explanation = question.explanation || question.feedback || "Review the benchmark response and the scenario details.";
    if (attempt.category === "sjt") {
      explanation = question.feedback;
    }
    return `<article class="oa-result-question"><div class="oa-result-question-top"><strong>Question ${index + 1}</strong><span class="${correct ? "oa-result-correct" : "oa-result-incorrect"}">${attempt.category === "sjt" ? `${scoreSJTQuestion(question, answer)}/10 pair marks` : (correct ? "10/10 marks" : "0/10 marks")}</span></div><p>${escapeHtml(question.prompt)}</p><div class="oa-result-answer"><span>Your answer</span><strong>${escapeHtml(getUserAnswerLabel(question, attempt.category, answer))}</strong></div><div class="oa-result-answer"><span>Expected answer</span><strong>${escapeHtml(getCorrectAnswerLabel(question, attempt.category))}</strong></div><p class="oa-explanation">${escapeHtml(explanation)}</p></article>`;
  }

  function scoreSJTQuestion(question, answer) {
    if (!Array.isArray(answer) || answer.length !== 5) return 0;
    let points = 0;
    for (let i = 0; i < answer.length; i++) {
      for (let j = i + 1; j < answer.length; j++) {
        if (question.benchmark.indexOf(answer[i]) < question.benchmark.indexOf(answer[j])) points++;
      }
    }
    return points;
  }

  function renderLeaderboard() {
    stopTimer();
    currentView = "leaderboard";
    const overall = getOverallBestScore();
    const visitorReady = overall !== null;
    const visitorName = sessionData.visitorName || "";
    const rows = STATIC_LEADERBOARD.map(person => ({ ...person, isVisitor: false }));
    if (visitorReady && sessionData.visitorSubmitted && visitorName) rows.push({ name: visitorName, score: overall, label: "Your temporary score", isVisitor: true });
    rows.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
    let previousScore = null;
    let rank = 0;
    const rankedRows = rows.map((row, index) => {
      if (row.score !== previousScore) rank = index + 1;
      previousScore = row.score;
      return { ...row, rank };
    });
    const entryForm = !visitorReady
      ? `<div class="oa-leaderboard-notice"><strong>Complete all four categories to qualify.</strong><p>Your best Exam Mode score in Numerical, Verbal, SJT and Coding will be added together, out of 480. Practice attempts do not count towards the leaderboard.</p><div class="oa-leaderboard-progress">${CATEGORY_ORDER.map(category => `<span class="${getBestExamScore(category) !== null ? "is-complete" : ""}">${getBestExamScore(category) !== null ? "✓" : "○"} ${CATEGORY_META[category].short}</span>`).join("")}</div></div>`
      : (!sessionData.visitorSubmitted
          ? `<form class="oa-leaderboard-form" id="oa-leaderboard-form"><label for="oa-display-name">Choose a display name</label><input id="oa-display-name" name="displayName" maxlength="24" required placeholder="Your display name" value="${escapeHtml(visitorName)}"><p>Your entry is temporary and visible only in this browser tab session.</p><button type="submit" class="oa-pill-button">Add my score · ${overall}/480 ↗</button></form>`
          : `<div class="oa-leaderboard-notice is-submitted"><strong>Your score is on this session's leaderboard.</strong><p>${escapeHtml(visitorName)} · ${overall}/480. Refreshing the page will keep it in this tab session; closing the tab normally clears it.</p></div>`);

    viewContainer().innerHTML = `
      <div class="oa-subnav"><button type="button" class="oa-back-button" data-action="dashboard">← OA Prep dashboard</button></div>
      <header class="oa-intro-heading"><span class="oa-eyebrow">OA PREP · RANKINGS</span><h1>Current leaderboard</h1><p>Static demonstration participants, with an optional temporary visitor entry.</p></header>
      <section class="oa-leaderboard-panel"><div class="oa-leaderboard-head"><div><span class="oa-eyebrow">OVERALL SCORE</span><h2>Top performers</h2></div><span class="oa-leaderboard-total">OUT OF 480</span></div>
      <div class="oa-leaderboard-rows">${rankedRows.map(row => `<div class="oa-leaderboard-row ${row.isVisitor ? "is-visitor" : ""}"><span class="oa-rank-position">${String(row.rank).padStart(2, "0")}</span><span class="oa-rank-avatar">${escapeHtml(row.name.split(/\s+/).map(part => part[0]).slice(0, 2).join("").toUpperCase())}</span><span class="oa-rank-person"><strong>${escapeHtml(row.name)}${row.isVisitor ? " (You)" : ""}</strong><small>${escapeHtml(row.label)}</small></span><strong class="oa-rank-score">${row.score}<small>/480</small></strong></div>`).join("")}</div></section>
      ${entryForm}<p class="oa-demo-disclaimer">Demo leaderboard: the sample participants and scores are fixed. Visitor submissions are stored in sessionStorage in this browser tab only. They are not shared with other visitors or devices and are not securely verified.</p>`;
  }

  function handleClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    if (button.disabled) return;

    if (action === "dashboard") return renderDashboard();
    if (action === "leaderboard") return renderLeaderboard();
    if (action === "open-category") return renderCategoryIntro(button.dataset.category);
    if (action === "choose-mode") return renderInstructionsForMode(button.dataset.category, button.dataset.mode);
    if (action === "review-category") return renderReviewList(button.dataset.category);
    if (action === "review-attempt") {
      const attempt = sessionData.attempts.find(item => item.id === button.dataset.attemptId);
      if (attempt) renderResults(attempt);
      return;
    }
    if (action === "begin-assessment") {
      const extra = root.querySelector('input[name="oa-extra-time"]:checked')?.value === "extended";
      return startAssessment(button.dataset.category, button.dataset.mode, extra);
    }
    if (action === "coding-preview") return renderCodingPreview();
    if (action === "start-coding") return startCodingExam();
    if (action === "previous-question") return moveQuestion(-1);
    if (action === "next-question") return moveQuestion(1);
    if (action === "jump-question") return jumpQuestion(Number(button.dataset.index));
    if (action === "toggle-flag") {
      const index = currentAttempt.currentIndex;
      currentAttempt.flagged = currentAttempt.flagged.includes(index) ? currentAttempt.flagged.filter(item => item !== index) : [...currentAttempt.flagged, index];
      renderAssessment();
      return;
    }
    if (action === "confirm-submit") return showSubmissionConfirmation();
    if (action === "return-assessment") { currentAttempt.currentIndex = Math.min(currentAttempt.currentIndex, getQuestionBank(currentAttempt.category).length - 1); return renderAssessment(); }
    if (action === "submit-final") return submitAttempt(false);
    if (action === "leave-assessment") {
      if (window.confirm("Exit this assessment? Your unfinished answers will be lost.")) { stopTimer(); currentAttempt = null; renderDashboard(); }
      return;
    }
    if (action === "move-rank") {
      const question = currentQuestion();
      const index = Number(button.dataset.index);
      const direction = button.dataset.direction === "up" ? -1 : 1;
      let order = currentAttempt.answers[currentAttempt.currentIndex];
      if (!Array.isArray(order)) order = Object.keys(question.options);
      const next = index + direction;
      if (next < 0 || next >= order.length) return;
      [order[index], order[next]] = [order[next], order[index]];
      recordAnswer(currentAttempt.currentIndex, order);
      renderAssessment();
      const moved = order[next];
      const target = root.querySelector(`[data-rank-index="${next}"] button[data-action="move-rank"][data-direction="up"]`);
      if (target) target.focus();
      announce(`Option ${moved} moved to rank ${next + 1}.`);
      return;
    }
  }

  function handleInput(event) {
    if (event.target.id === "oa-code-editor" && currentAttempt?.category === "coding") {
      currentAttempt.submissions[currentAttempt.challengeIndex] = event.target.value;
      const pre = root.querySelector("#oa-code-highlight");
      if (pre) pre.innerHTML = highlightCode(event.target.value, currentAttempt.language);
    }
    if (event.target.id === "oa-numeric-answer" && currentAttempt) {
      const value = event.target.value.trim();
      recordAnswer(currentAttempt.currentIndex, value);
    }
  }

  function handleChange(event) {
    if (event.target.name === "oa-answer" && currentAttempt) {
      recordAnswer(currentAttempt.currentIndex, event.target.value);
    }
    if (event.target.id === "oa-code-language") {
      const language = event.target.value;
      const challengeIndex = Number(event.target.dataset.challengeIndex || 0);
      const editor = root.querySelector("#oa-code-editor");
      if (editor && CODING_CHALLENGES[challengeIndex]) {
        editor.value = CODING_CHALLENGES[challengeIndex].starter[language];
        editor.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
  }

  function handleKeydown(event) {
    if (event.key === "Enter" && event.target.id === "oa-numeric-answer") {
      event.preventDefault();
      const feedback = root.querySelector("#oa-question-feedback");
      if (validateCurrentAnswer()) moveQuestion(1);
      else if (feedback) feedback.focus();
    }
  }

  function handleDragStart(event) {
    const item = event.target.closest(".oa-ranking-item");
    if (!item || !currentAttempt || currentAttempt.category !== "sjt") return;
    dragSourceIndex = Number(item.dataset.rankIndex);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(dragSourceIndex));
    item.classList.add("is-dragging");
  }

  function handleDragOver(event) {
    if (event.target.closest(".oa-ranking-item")) event.preventDefault();
  }

  function handleDrop(event) {
    const target = event.target.closest(".oa-ranking-item");
    if (!target || dragSourceIndex === null || !currentAttempt) return;
    event.preventDefault();
    const targetIndex = Number(target.dataset.rankIndex);
    if (targetIndex === dragSourceIndex) return;
    const question = currentQuestion();
    let order = currentAttempt.answers[currentAttempt.currentIndex];
    if (!Array.isArray(order)) order = Object.keys(question.options);
    const [moved] = order.splice(dragSourceIndex, 1);
    order.splice(targetIndex, 0, moved);
    recordAnswer(currentAttempt.currentIndex, order);
    renderAssessment();
    announce(`Option ${moved} moved to rank ${targetIndex + 1}.`);
  }

  function handleDragEnd(event) {
    const item = event.target.closest(".oa-ranking-item");
    if (item) item.classList.remove("is-dragging");
    dragSourceIndex = null;
  }

  function startCodingExam() {
    if (!CODE_RUNNER_READY) return;
    renderCodingRunnerIntro();
  }

  function renderCodingRunnerIntro() {
    currentView = "coding-setup";
    viewContainer().innerHTML = `
      <div class="oa-subnav"><button type="button" class="oa-back-button" data-action="open-category" data-category="coding">← Coding overview</button></div>
      <header class="oa-intro-heading"><span class="oa-eyebrow">CODING EXAM SETUP</span><h1>Choose your programming language</h1><p>You must use the same language for all three challenges.</p></header>
      <section class="oa-instructions-panel"><label for="oa-language-select">Programming language</label><select id="oa-language-select">${LANGUAGES.map(language => `<option>${language}</option>`).join("")}</select><fieldset class="oa-extra-time"><legend>Would you benefit from 50% additional time?</legend><label><input type="radio" name="oa-code-extra" value="standard" checked><span><strong>Standard time</strong><small>60 minutes</small></span></label><label><input type="radio" name="oa-code-extra" value="extended"><span><strong>50% additional time</strong><small>90 minutes</small></span></label><p>You do not need to provide a reason.</p></fieldset></section>
      <div class="oa-intro-actions"><button type="button" class="oa-pill-button" data-action="begin-coding">Start coding exam ↗</button></div>`;
  }

  function beginCodingExam() {
    // Actual execution requires a separately configured isolated runner.
    const language = root.querySelector("#oa-language-select")?.value || "Python";
    const extra = root.querySelector('input[name="oa-code-extra"]:checked')?.value === "extended";
    currentAttempt = {
      id: `oa-code-${Date.now()}`,
      category: "coding",
      mode: "exam",
      language,
      startedAt: Date.now(),
      durationSeconds: extra ? 90 * 60 : 60 * 60,
      endAt: Date.now() + (extra ? 90 * 60 : 60 * 60) * 1000,
      extraTime: extra,
      challengeIndex: 0,
      submissions: {},
      publicTests: {},
      flagged: [],
      answers: {}
    };
    renderCodingChallenge();
    startCodingTimer();
  }

  let codeTimerHandle = null;
  function startCodingTimer() {
    if (codeTimerHandle) clearInterval(codeTimerHandle);
    codeTimerHandle = setInterval(() => {
      if (!currentAttempt || currentAttempt.category !== "coding") return;
      const remaining = Math.max(0, Math.ceil((currentAttempt.endAt - Date.now()) / 1000));
      const timer = root.querySelector("#oa-coding-timer");
      if (timer) timer.textContent = formatTime(remaining);
      if (timer) timer.classList.toggle("is-low", remaining <= 60);
      if (remaining <= 0) {
        clearInterval(codeTimerHandle);
        codeTimerHandle = null;
        submitCodingExam(true);
      }
    }, 1000);
  }

  function renderCodingChallenge() {
    currentView = "coding-exam";
    const index = currentAttempt.challengeIndex;
    const challenge = CODING_CHALLENGES[index];
    const previous = index > 0;
    const next = index < CODING_CHALLENGES.length - 1;
    const starter = currentAttempt.submissions[index] || challenge.starter[currentAttempt.language];
    viewContainer().innerHTML = `
      <div class="oa-assessment-topbar"><div><button class="oa-back-button" type="button" data-action="leave-coding">← Exit coding exam</button><span class="oa-assessment-title">Coding Preparation <small>${escapeHtml(currentAttempt.language.toUpperCase())}</small></span></div><div class="oa-timer-wrap"><span>TIME REMAINING</span><strong id="oa-coding-timer">${formatTime(Math.max(0, Math.ceil((currentAttempt.endAt - Date.now()) / 1000)))}</strong></div></div>
      <div class="oa-coding-progress"><div class="oa-coding-challenge-tabs">${CODING_CHALLENGES.map((item, i) => `<button type="button" class="${i === index ? "is-current" : (currentAttempt.submissions[i] ? "is-saved" : "")}" data-action="coding-jump" data-index="${i}">0${i + 1} · ${escapeHtml(item.title)}</button>`).join("")}</div><span>Challenge ${index + 1} of 3 · 10 marks</span></div>
      <div class="oa-coding-layout"><section class="oa-coding-brief"><span class="oa-eyebrow">${escapeHtml(challenge.source)} · ${escapeHtml(challenge.difficulty)}</span><h1>${escapeHtml(challenge.title)}</h1><p>${escapeHtml(challenge.prompt)}</p><h3>Examples</h3>${challenge.examples.map(example => `<div class="oa-example"><span>Input</span><code>${escapeHtml(example.input)}</code><span>Output</span><code>${escapeHtml(example.output)}</code></div>`).join("")}<p class="oa-muted"><strong>Constraints:</strong> ${escapeHtml(challenge.constraints)}</p><p class="oa-muted"><strong>Target complexity:</strong> ${escapeHtml(challenge.target)}</p></section>
      <section class="oa-coding-editor-panel"><div class="oa-editor-toolbar"><strong>Code editor</strong><span>${escapeHtml(currentAttempt.language)}</span></div><label class="oa-visually-hidden" for="oa-code-editor">Write your ${escapeHtml(currentAttempt.language)} solution for ${escapeHtml(challenge.title)}</label><div class="oa-code-editor-wrap"><pre id="oa-code-highlight" aria-hidden="true">${highlightCode(starter, currentAttempt.language)}</pre><textarea id="oa-code-editor" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Code editor">${escapeHtml(starter)}</textarea></div><div class="oa-editor-actions"><button type="button" class="oa-secondary-button" data-action="run-code">Run sample tests</button><button type="button" class="oa-pill-button" data-action="save-code">Save solution</button></div><div class="oa-code-output" id="oa-code-output" role="status" aria-live="polite">${currentAttempt.publicTests[index] ? escapeHtml(currentAttempt.publicTests[index]) : "Run sample tests to see execution feedback. The runner is configured through the isolated service endpoint."}</div></section></div>
      <div class="oa-question-actions"><button class="oa-secondary-button" type="button" data-action="coding-previous" ${previous ? "" : "disabled"}>← Previous challenge</button><button class="oa-flag-button" type="button" data-action="coding-flag">◇ Flag challenge</button>${next ? `<button class="oa-pill-button" type="button" data-action="coding-next">Next challenge →</button>` : `<button class="oa-pill-button" type="button" data-action="coding-confirm-submit">Submit coding exam ↗</button>`}</div>`;
    const editor = root.querySelector("#oa-code-editor");
    if (editor) {
      editor.addEventListener("input", () => {
        const pre = root.querySelector("#oa-code-highlight");
        if (pre) pre.innerHTML = highlightCode(editor.value, currentAttempt.language);
        currentAttempt.submissions[currentAttempt.challengeIndex] = editor.value;
      });
      editor.addEventListener("scroll", () => {
        const pre = root.querySelector("#oa-code-highlight");
        if (pre) { pre.scrollTop = editor.scrollTop; pre.scrollLeft = editor.scrollLeft; }
      });
    }
  }

  function highlightCode(code, language) {
    const keywords = {
      Python: "def return class if else elif for while in range import from as try except with lambda True False None pass and or not",
      JavaScript: "function return const let var if else for while new class this true false null async await try catch throw",
      Java: "public private protected static void int long double float boolean char String return new class if else for while this null true false",
      "C++": "int long double float bool char string void return class public private static const auto if else for while new nullptr true false",
      "C#": "public private protected static void int long double float bool char string return class new if else for while this null true false var"
    };
    const set = new Set((keywords[language] || "").split(/\s+/));
    const token = /(\/\*[^]*?\*\/|\/\/[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b[A-Za-z_$][\w$]*\b|\b\d+(?:\.\d+)?\b)/g;
    let result = "";
    let last = 0;
    for (const match of code.matchAll(token)) {
      const index = match.index;
      result += escapeHtml(code.slice(last, index));
      const value = match[0];
      let cls = "";
      if (/^(\/\*|\/\/|#)/.test(value)) cls = "oa-code-comment";
      else if (/^["'`]/.test(value)) cls = "oa-code-string";
      else if (/^\d/.test(value)) cls = "oa-code-number";
      else if (set.has(value)) cls = "oa-code-keyword";
      result += cls ? `<span class="${cls}">${escapeHtml(value)}</span>` : escapeHtml(value);
      last = index + value.length;
    }
    result += escapeHtml(code.slice(last));
    return result + (code.endsWith("\n") ? " " : "");
  }

  async function runCodeForCurrentChallenge() {
    const editor = root.querySelector("#oa-code-editor");
    const output = root.querySelector("#oa-code-output");
    const index = currentAttempt.challengeIndex;
    if (!editor || !output) return;
    currentAttempt.submissions[index] = editor.value;
    if (!CODE_RUNNER_URL) {
      output.textContent = "The isolated code execution service is not configured. Your code has been saved in this page, but it has not been executed.";
      return;
    }
    output.textContent = "Running visible sample tests…";
    try {
      const response = await fetch(`${CODE_RUNNER_URL.replace(/\/$/, "")}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId: CODING_CHALLENGES[index].id, language: currentAttempt.language, sourceCode: editor.value, testMode: "visible" })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "The code runner returned an error.");
      output.textContent = result.message || JSON.stringify(result.tests || result, null, 2);
    } catch (error) {
      output.textContent = `Unable to run code: ${error.message}. Check the isolated runner connection.`;
    }
  }

  function saveCurrentCode() {
    const editor = root.querySelector("#oa-code-editor");
    if (!editor) return;
    currentAttempt.submissions[currentAttempt.challengeIndex] = editor.value;
    const output = root.querySelector("#oa-code-output");
    if (output) output.textContent = "Solution saved for this coding exam session. It will be included in final submission.";
  }

  function moveCodingChallenge(index) {
    if (index < 0 || index >= CODING_CHALLENGES.length) return;
    saveCurrentCode();
    currentAttempt.challengeIndex = index;
    renderCodingChallenge();
  }

  async function submitCodingExam(autoSubmitted) {
    if (!currentAttempt || currentAttempt.category !== "coding") return;
    saveCurrentCode();
    if (codeTimerHandle) clearInterval(codeTimerHandle);
    codeTimerHandle = null;
    if (!CODE_RUNNER_READY) {
      renderCodingRunnerUnavailable();
      return;
    }
    const payload = {
      language: currentAttempt.language,
      autoSubmitted: Boolean(autoSubmitted),
      challenges: CODING_CHALLENGES.map((challenge, index) => ({
        challengeId: challenge.id,
        sourceCode: currentAttempt.submissions[index] || ""
      }))
    };
    currentView = "coding-evaluating";
    viewContainer().innerHTML = `<div class="oa-empty-state"><span aria-hidden="true">⌛</span><h1>Evaluating your solutions</h1><p>Your submissions are being checked against the hidden test suite. Keep this page open while the secure runner returns the results.</p></div>`;
    try {
      const response = await fetch(`${CODE_RUNNER_URL.replace(/\/$/, "")}/evaluate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "The code runner returned an error.");
      if (!Array.isArray(result.scores) || result.scores.length !== 3) {
        throw new Error("The evaluation response did not include a score for all three challenges.");
      }
      const totalScore = result.scores.reduce((total, item) => {
        const score = Number(item.score);
        if (!Number.isFinite(score) || score < 0 || score > 10) throw new Error("The runner returned an invalid challenge score.");
        return total + score;
      }, 0);
      const completedAt = Date.now();
      const attempt = {
        id: currentAttempt.id,
        category: "coding",
        mode: "exam",
        startedAt: currentAttempt.startedAt,
        completedAt,
        durationSeconds: currentAttempt.durationSeconds,
        elapsedSeconds: Math.max(0, Math.round((completedAt - currentAttempt.startedAt) / 1000)),
        extraTime: currentAttempt.extraTime,
        autoSubmitted: Boolean(autoSubmitted),
        language: currentAttempt.language,
        score: totalScore,
        maxScore: 30,
        codingResults: result.scores,
        submissions: currentAttempt.submissions
      };
      sessionData.attempts.push(attempt);
      saveSessionData();
      currentAttempt = null;
      renderCodingResults(attempt);
    } catch (error) {
      currentView = "coding-evaluation-error";
      viewContainer().innerHTML = `<div class="oa-empty-state"><span aria-hidden="true">!</span><h1>We couldn't complete the evaluation</h1><p>${escapeHtml(error.message)} Your submitted code has not been assigned a score. Return to the dashboard and try again after the runner connection has been checked.</p><button type="button" class="oa-pill-button" data-action="dashboard">Return to OA Prep ↗</button></div>`;
    }
  }

  function renderCodingRunnerUnavailable() {
    currentView = "coding-unavailable";
    viewContainer().innerHTML = `<div class="oa-empty-state"><span aria-hidden="true">⚙</span><h1>Code runner required</h1><p>Your code editor and challenge answers are available in the interface, but no secure isolated execution service is configured. No coding score has been invented or awarded.</p><button type="button" class="oa-pill-button" data-action="dashboard">Return to OA Prep ↗</button></div>`;
  }

  function renderCodingResults(attempt) {
    currentView = "coding-results";
    const pct = Math.round(attempt.score / 30 * 100);
    const results = attempt.codingResults.map((item, index) => {
      const challenge = CODING_CHALLENGES[index];
      return `<article class="oa-result-question"><div class="oa-result-question-top"><strong>Challenge ${index + 1} · ${escapeHtml(challenge.title)}</strong><span class="oa-result-correct">${Number(item.score)}/10 marks</span></div><p>${escapeHtml(item.summary || item.message || "Final evaluation completed by the secure runner.")}</p>${item.passedTests !== undefined ? `<div class="oa-result-answer"><span>Passed tests</span><strong>${escapeHtml(item.passedTests)}</strong></div>` : ""}${item.totalTests !== undefined ? `<div class="oa-result-answer"><span>Total tests</span><strong>${escapeHtml(item.totalTests)}</strong></div>` : ""}</article>`;
    }).join("");
    viewContainer().innerHTML = `
      <div class="oa-subnav"><button type="button" class="oa-back-button" data-action="dashboard">← OA Prep dashboard</button><button type="button" class="oa-quiet-button" data-action="leaderboard">Leaderboard ↗</button></div>
      <header class="oa-intro-heading"><span class="oa-eyebrow">CODING EXAM COMPLETE</span><h1>Your coding results</h1><p>${escapeHtml(attempt.language)} · ${attempt.autoSubmitted ? "Automatically submitted when time expired" : "Submitted successfully"}</p></header>
      <section class="oa-result-hero"><div class="oa-result-score"><strong>${attempt.score}</strong><span>out of 30</span></div><div class="oa-result-details"><span class="oa-eyebrow">YOUR SCORE</span><h2>${pct}%</h2><p>Three challenges · 10 marks each</p><p>Time taken: ${formatTime(attempt.elapsedSeconds)}</p></div></section>
      <div class="oa-section-heading"><div><span class="oa-eyebrow">CHALLENGE BREAKDOWN</span><h2>Evaluation results</h2></div></div>
      <div class="oa-results-list">${results}</div><div class="oa-intro-actions"><button type="button" class="oa-pill-button" data-action="dashboard">Back to OA Prep ↗</button></div>`;
  }

  function handleCodingClick(action, button) {
    if (action === "begin-coding") return beginCodingExam();
    if (action === "coding-jump") return moveCodingChallenge(Number(button.dataset.index));
    if (action === "coding-next") return moveCodingChallenge(Math.min(2, currentAttempt.challengeIndex + 1));
    if (action === "coding-previous") return moveCodingChallenge(Math.max(0, currentAttempt.challengeIndex - 1));
    if (action === "save-code") return saveCurrentCode();
    if (action === "run-code") return runCodeForCurrentChallenge();
    if (action === "coding-confirm-submit") return submitCodingExam(false);
    if (action === "coding-flag") {
      const i = currentAttempt.challengeIndex;
      currentAttempt.flagged = currentAttempt.flagged.includes(i) ? currentAttempt.flagged.filter(v => v !== i) : [...currentAttempt.flagged, i];
      button.classList.toggle("is-flagged", currentAttempt.flagged.includes(i));
      button.textContent = currentAttempt.flagged.includes(i) ? "◆ Challenge flagged" : "◇ Flag challenge";
    }
    if (action === "leave-coding") {
      if (window.confirm("Exit the coding examination? Your unfinished code will be lost.")) {
        if (codeTimerHandle) clearInterval(codeTimerHandle);
        codeTimerHandle = null;
        currentAttempt = null;
        renderDashboard();
      }
    }
  }

  const originalHandleClick = handleClick;
  handleClick = function (event) {
    const button = event.target.closest("[data-action]");
    if (button) {
      const codingActions = ["begin-coding", "coding-jump", "coding-next", "coding-previous", "save-code", "run-code", "coding-confirm-submit", "coding-flag", "leave-coding"];
      if (codingActions.includes(button.dataset.action)) return handleCodingClick(button.dataset.action, button);
    }
    return originalHandleClick(event);
  };

  function renderLeaderboardFormSubmit(event) {
    if (event.target.id !== "oa-leaderboard-form") return;
    event.preventDefault();
    const input = root.querySelector("#oa-display-name");
    const name = input?.value.trim().replace(/\s+/g, " ");
    if (!name) {
      input?.focus();
      return;
    }
    sessionData.visitorName = name.slice(0, 24);
    sessionData.visitorSubmitted = true;
    saveSessionData();
    renderLeaderboard();
  }

  // Re-rendered forms still bubble to this one root listener.
  function mount() {
    if (!addPageAndNavigation()) return;
    root.innerHTML = '<div class="oa-app" id="oa-app" aria-live="off"><div id="oa-view"></div></div>';
    renderDashboard();
    root.addEventListener("click", handleClick);
    root.addEventListener("input", handleInput);
    root.addEventListener("change", handleChange);
    root.addEventListener("keydown", handleKeydown);
    root.addEventListener("dragstart", handleDragStart);
    root.addEventListener("dragover", handleDragOver);
    root.addEventListener("drop", handleDrop);
    root.addEventListener("dragend", handleDragEnd);
    root.addEventListener("submit", renderLeaderboardFormSubmit);
  }

  mount();

  // If the host app navigates away during an exam, timers continue. Warn before
  // an accidental close/reload so unfinished answers are not silently lost.
  window.addEventListener("beforeunload", event => {
    if (currentAttempt && ["assessment", "confirm-submit", "coding-exam", "coding-evaluating"].includes(currentView)) {
      event.preventDefault();
      event.returnValue = "An assessment is in progress. Leaving may discard your answers.";
    }
  });
})();
