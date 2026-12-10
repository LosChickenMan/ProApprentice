use axum::{
    Json, Router,
    extract::{DefaultBodyLimit, State},
    http::{HeaderMap, StatusCode},
    response::IntoResponse,
    routing::{get, post},
};
use reqwest::Client;
use serde::Deserialize;
use serde_json::{Value, json};
use std::{
    collections::{HashMap, VecDeque},
    fmt::Write as FmtWrite,
    net::SocketAddr,
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};
use tokio::sync::Semaphore;
use tracing_subscriber::EnvFilter;

const OLLAMA_MODEL: &str = "qwen3.5:9b";

const CAREER_QUESTION_TEXT: [&str; 10] = [
    "Which area of technology interests you most?",
    "Which of these activities would you find most interesting?",
    "How would you prefer to work with technology?",
    "Which type of challenge sounds most appealing?",
    "What would motivate you most in a technology career?",
    "A friend's laptop won't connect to the Wi-Fi. What's your first instinct?",
    "How comfortable are you explaining tech to people who aren't techy?",
    "When you're learning something new, you prefer to…",
    "How do you handle pressure?",
    "How do you feel about spreadsheets?",
];

const CAREER_QUESTION_OPTIONS: [&[&str]; 10] = [
    &[
        "Artificial intelligence and machine learning.",
        "Cybersecurity and online safety.",
        "Software and application development.",
        "Not sure.",
    ],
    &[
        "Creating websites, apps or computer programmes.",
        "Protecting computers and organisations from online threats.",
        "Analysing information to identify patterns and trends.",
        "Not sure.",
    ],
    &[
        "Working independently on technical challenges.",
        "Working with a team to develop new products.",
        "Helping customers or colleagues with technical issues.",
        "Not sure.",
    ],
    &[
        "A logical or mathematical problem.",
        "A practical problem involving computers or equipment.",
        "A creative problem involving design and user experience.",
        "Not sure.",
    ],
    &[
        "Creating new technology and developing innovative products.",
        "Protecting people and organisations from digital threats.",
        "Using information and technology to solve real-world problems.",
        "Not sure.",
    ],
    &[
        "Check the settings, restart the router and work through it step by step.",
        "Wonder whether something suspicious is happening on the network.",
        "Look up how many other people are reporting the same problem.",
        "Not sure.",
    ],
    &[
        "Very. I enjoy helping people understand things.",
        "Comfortable, especially if I can use charts or numbers.",
        "I'd enjoy presenting ideas and persuading people.",
        "I'd rather focus on the technical work itself.",
    ],
    &[
        "Get hands-on and take things apart to see how they work.",
        "Build something small and keep improving it.",
        "Find out how it could go wrong or be misused.",
        "Not sure.",
    ],
    &[
        "I stay calm when something urgent breaks and needs fixing fast.",
        "I like to investigate carefully, even when time is tight.",
        "I work best with clear deadlines I can plan around.",
    ],
    &[
        "I love them: formulas, sorting and charts.",
        "They're useful for planning budgets or projects.",
        "I'd rather write a program to do the job.",
        "Not sure / I haven't used them much.",
    ],
];

#[derive(Clone)]
struct AppState {
    client: Client,
    piston_url: String,
    ollama_url: String,
    ollama_client: Client,
    slots: Arc<Semaphore>,
    limiter: Arc<RateLimiter>,
}

#[derive(Default)]
struct RateLimiter {
    requests: Mutex<HashMap<String, VecDeque<Instant>>>,
}

impl RateLimiter {
    fn allow(&self, key: String, limit: usize, window: Duration) -> bool {
        let Ok(mut map) = self.requests.lock() else {
            return false;
        };
        let now = Instant::now();
        let events = map.entry(key).or_default();

        while events
            .front()
            .is_some_and(|t| now.duration_since(*t) >= window)
        {
            events.pop_front();
        }

        if events.len() >= limit {
            return false;
        }

        events.push_back(now);
        true
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RunRequest {
    challenge_id: String,
    language: String,
    source_code: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct EvaluationChallenge {
    challenge_id: String,
    source_code: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct EvaluateRequest {
    language: String,
    challenges: Vec<EvaluationChallenge>,
    #[serde(default)]
    auto_submitted: bool,
}

#[derive(Deserialize)]
struct ChatRequest {
    messages: Vec<ChatMessage>,
}

#[derive(Deserialize)]
struct ChatMessage {
    role: String,
    content: String,
}

#[derive(Deserialize)]
struct CareerAssessmentRequest {
    answers: Vec<usize>,
}

#[derive(Clone, Copy)]
enum Tier {
    Core,
    Edge,
    Performance,
}

#[derive(Clone)]
enum CaseData {
    TwoSum {
        nums: Vec<i32>,
        target: i32,
        expected: Vec<i32>,
    },
    AddTwoNumbers {
        first: Vec<i32>,
        second: Vec<i32>,
        expected: Vec<i32>,
    },
    LongestSubstring {
        input: String,
        expected: usize,
    },
}

#[derive(Clone)]
struct TestCase {
    label: &'static str,
    tier: Tier,
    data: CaseData,
}

fn two_sum_case(
    label: &'static str,
    nums: Vec<i32>,
    target: i32,
    expected: Vec<i32>,
    tier: Tier,
) -> TestCase {
    TestCase {
        label,
        tier,
        data: CaseData::TwoSum {
            nums,
            target,
            expected,
        },
    }
}

fn add_case(
    label: &'static str,
    first: Vec<i32>,
    second: Vec<i32>,
    expected: Vec<i32>,
    tier: Tier,
) -> TestCase {
    TestCase {
        label,
        tier,
        data: CaseData::AddTwoNumbers {
            first,
            second,
            expected,
        },
    }
}

fn substring_case(label: &'static str, input: String, expected: usize, tier: Tier) -> TestCase {
    TestCase {
        label,
        tier,
        data: CaseData::LongestSubstring { input, expected },
    }
}

fn tests_for(challenge: &str) -> Option<Vec<TestCase>> {
    let core = Tier::Core;
    let edge = Tier::Edge;
    let performance = Tier::Performance;

    Some(match challenge {
        "two-sum" => {
            let mut large_a: Vec<i32> = (0..4000).collect();
            large_a.push(10000);
            let mut large_b: Vec<i32> = (0..6000).collect();
            large_b.push(20000);

            vec![
                two_sum_case("Sample 1", vec![2, 7, 11, 15], 9, vec![0, 1], core),
                two_sum_case("Sample 2", vec![3, 2, 4], 6, vec![1, 2], core),
                two_sum_case("Sample 3", vec![3, 3], 6, vec![0, 1], core),
                two_sum_case("Unique pair", vec![5, 75, 25], 100, vec![1, 2], core),
                two_sum_case("Negative values", vec![-3, 4, 3, 90], 0, vec![0, 2], edge),
                two_sum_case("Zero duplicates", vec![0, 4, 3, 0], 0, vec![0, 3], edge),
                two_sum_case(
                    "Large integers",
                    vec![1_000_000_000, -1_000_000_000],
                    0,
                    vec![0, 1],
                    edge,
                ),
                two_sum_case("Pair near end", vec![1, 5, 3, 7], 8, vec![0, 3], edge),
                two_sum_case(
                    "Large input A",
                    large_a,
                    13997,
                    vec![3997, 4000],
                    performance,
                ),
                two_sum_case(
                    "Large input B",
                    large_b,
                    25997,
                    vec![5997, 6000],
                    performance,
                ),
            ]
        }
        "add-two-numbers" => {
            let nines = vec![9; 100];
            let mut expected_one = vec![0; 100];
            expected_one.push(1);
            let mut expected_two = vec![8];
            expected_two.extend(vec![9; 99]);
            expected_two.push(1);

            vec![
                add_case(
                    "Sample 1",
                    vec![2, 4, 3],
                    vec![5, 6, 4],
                    vec![7, 0, 8],
                    core,
                ),
                add_case("Sample 2", vec![0], vec![0], vec![0], core),
                add_case(
                    "Sample 3",
                    vec![9, 9, 9, 9, 9, 9, 9],
                    vec![9, 9, 9, 9],
                    vec![8, 9, 9, 9, 0, 0, 0, 1],
                    core,
                ),
                add_case("Carry at final digit", vec![9], vec![1], vec![0, 1], core),
                add_case("Unequal lengths", vec![1, 8], vec![0], vec![1, 8], edge),
                add_case(
                    "Carry through both digits",
                    vec![9, 9],
                    vec![9, 9],
                    vec![8, 9, 1],
                    edge,
                ),
                add_case(
                    "Several carries",
                    vec![1, 2, 3],
                    vec![9, 9, 9],
                    vec![0, 2, 3, 1],
                    edge,
                ),
                add_case(
                    "Longer first list",
                    vec![9, 0, 1, 2],
                    vec![1],
                    vec![0, 1, 1, 2],
                    edge,
                ),
                add_case(
                    "100-digit carry",
                    nines.clone(),
                    vec![1],
                    expected_one,
                    performance,
                ),
                add_case(
                    "100-digit addition",
                    nines.clone(),
                    nines,
                    expected_two,
                    performance,
                ),
            ]
        }
        "longest-substring" => {
            let alphabet = "abcdefghijklmnopqrstuvwxyz";
            let long_a: String = alphabet.chars().cycle().take(100_000).collect();
            let long_b: String = alphabet.chars().cycle().take(80_000).collect();

            vec![
                substring_case("Sample 1", "abcabcbb".into(), 3, core),
                substring_case("Sample 2", "bbbbb".into(), 1, core),
                substring_case("Sample 3", "pwwkew".into(), 3, core),
                substring_case("Empty string", "".into(), 0, core),
                substring_case("Single space", " ".into(), 1, edge),
                substring_case("Two distinct characters", "au".into(), 2, edge),
                substring_case("Repeated inside window", "abba".into(), 2, edge),
                substring_case("Repeated prefix", "dvdf".into(), 3, edge),
                substring_case("Long input A", long_a, 26, performance),
                substring_case("Long input B", long_b, 26, performance),
            ]
        }
        _ => return None,
    })
}

fn language_info(language: &str) -> Option<(&'static str, &'static str)> {
    match language.trim().to_ascii_lowercase().as_str() {
        "python" | "py" => Some(("python", "3.12.0")),
        "javascript" | "js" => Some(("javascript", "20.11.1")),
        "java" => Some(("java", "15.0.2")),
        "c++" | "cpp" => Some(("c++", "10.2.0")),
        "c#" | "csharp" | "cs" => Some(("csharp", "6.12.0")),
        _ => None,
    }
}

fn ints(values: &[i32]) -> String {
    format!(
        "[{}]",
        values
            .iter()
            .map(ToString::to_string)
            .collect::<Vec<_>>()
            .join(", ")
    )
}

fn csharp_array(values: &[i32]) -> String {
    format!(
        "new int[] {{ {} }}",
        values
            .iter()
            .map(ToString::to_string)
            .collect::<Vec<_>>()
            .join(", ")
    )
}

fn java_array(values: &[i32]) -> String {
    format!(
        "new int[]{{ {} }}",
        values
            .iter()
            .map(ToString::to_string)
            .collect::<Vec<_>>()
            .join(", ")
    )
}

fn cpp_vector(values: &[i32]) -> String {
    format!(
        "vector<int>{{ {} }}",
        values
            .iter()
            .map(ToString::to_string)
            .collect::<Vec<_>>()
            .join(", ")
    )
}

fn quoted(value: &str) -> String {
    serde_json::to_string(value).unwrap_or_else(|_| "\"\"".into())
}

fn case_code(language: &str, _challenge: &str, data: &CaseData, index: usize) -> String {
    let mut code = String::new();

    match (language, data) {
        (
            "python",
            CaseData::TwoSum {
                nums,
                target,
                expected,
            },
        ) => {
            let _ = write!(
                code,
                "try:\n    _r = two_sum({}, {})\n    _ok = _r is not None and sorted(list(_r)) == {}\nexcept BaseException:\n    _ok = False\nif _ok: _oa_passed += 1\nprint('OA_CASE:{}:' + ('PASS' if _ok else 'FAIL'))\n",
                ints(nums),
                target,
                ints(expected),
                index
            );
        }
        (
            "javascript",
            CaseData::TwoSum {
                nums,
                target,
                expected,
            },
        ) => {
            let _ = write!(
                code,
                "var _ok = false; try {{ const _r = twoSum({}, {}); _ok = _r != null && Array.from(_r).sort((a,b)=>a-b).join(',') === '{}'; }} catch(e) {{}} if (_ok) _oaPassed++; console.log('OA_CASE:{}:' + (_ok ? 'PASS' : 'FAIL'));\n",
                ints(nums),
                target,
                expected
                    .iter()
                    .map(ToString::to_string)
                    .collect::<Vec<_>>()
                    .join(","),
                index
            );
        }
        (
            "java",
            CaseData::TwoSum {
                nums,
                target,
                expected,
            },
        ) => {
            let _ = write!(
                code,
                "boolean _ok{} = false; try {{ int[] _r = new Solution().twoSum({}, {}); if (_r != null) {{ int[] _s = _r.clone(); Arrays.sort(_s); _ok{} = Arrays.equals(_s, {}); }} }} catch (Throwable ignored) {{}} if (_ok{}) _oaPassed++; System.out.println(\"OA_CASE:{}:\" + (_ok{} ? \"PASS\" : \"FAIL\"));\n",
                index,
                java_array(nums),
                target,
                index,
                java_array(expected),
                index,
                index,
                index
            );
        }
        (
            "c++",
            CaseData::TwoSum {
                nums,
                target,
                expected,
            },
        ) => {
            let _ = write!(
                code,
                "bool _ok{} = false; try {{ Solution _s; auto _r = _s.twoSum({}, {}); sort(_r.begin(), _r.end()); _ok{} = (_r == {}); }} catch (...) {{}} if (_ok{}) ++_oaPassed; cout << \"OA_CASE:{}:\" << (_ok{} ? \"PASS\" : \"FAIL\") << '\\n';\n",
                index,
                cpp_vector(nums),
                target,
                index,
                cpp_vector(expected),
                index,
                index,
                index
            );
        }
        (
            "csharp",
            CaseData::TwoSum {
                nums,
                target,
                expected,
            },
        ) => {
            let _ = write!(
                code,
                "bool _ok{} = false; try {{ int[] _r = new Solution().TwoSum({}, {}); if (_r != null) {{ Array.Sort(_r); _ok{} = _r.SequenceEqual({}); }} }} catch {{}} if (_ok{}) _oaPassed++; Console.WriteLine(\"OA_CASE:{}:\" + (_ok{} ? \"PASS\" : \"FAIL\"));\n",
                index,
                csharp_array(nums),
                target,
                index,
                csharp_array(expected),
                index,
                index,
                index
            );
        }

        (
            "python",
            CaseData::AddTwoNumbers {
                first,
                second,
                expected,
            },
        ) => {
            let _ = write!(
                code,
                "try:\n    _r = Solution().addTwoNumbers(__oa_build({}), __oa_build({}))\n    _ok = __oa_values(_r) == {}\nexcept BaseException:\n    _ok = False\nif _ok: _oa_passed += 1\nprint('OA_CASE:{}:' + ('PASS' if _ok else 'FAIL'))\n",
                ints(first),
                ints(second),
                ints(expected),
                index
            );
        }
        (
            "javascript",
            CaseData::AddTwoNumbers {
                first,
                second,
                expected,
            },
        ) => {
            let _ = write!(
                code,
                "var _ok = false; try {{ const _r = addTwoNumbers(__oaBuild({}), __oaBuild({})); _ok = JSON.stringify(__oaValues(_r)) === JSON.stringify({}); }} catch(e) {{}} if (_ok) _oaPassed++; console.log('OA_CASE:{}:' + (_ok ? 'PASS' : 'FAIL'));\n",
                ints(first),
                ints(second),
                ints(expected),
                index
            );
        }
        (
            "java",
            CaseData::AddTwoNumbers {
                first,
                second,
                expected,
            },
        ) => {
            let _ = write!(
                code,
                "boolean _ok{} = false; try {{ ListNode _r = new Solution().addTwoNumbers(build({}), build({})); _ok{} = values(_r).equals(Arrays.asList({})); }} catch (Throwable ignored) {{}} if (_ok{}) _oaPassed++; System.out.println(\"OA_CASE:{}:\" + (_ok{} ? \"PASS\" : \"FAIL\"));\n",
                index,
                java_array(first),
                java_array(second),
                index,
                expected
                    .iter()
                    .map(ToString::to_string)
                    .collect::<Vec<_>>()
                    .join(","),
                index,
                index,
                index
            );
        }
        (
            "c++",
            CaseData::AddTwoNumbers {
                first,
                second,
                expected,
            },
        ) => {
            let _ = write!(
                code,
                "bool _ok{} = false; try {{ Solution _s; auto _r = _s.addTwoNumbers(build({}), build({})); _ok{} = values(_r) == {}; }} catch (...) {{}} if (_ok{}) ++_oaPassed; cout << \"OA_CASE:{}:\" << (_ok{} ? \"PASS\" : \"FAIL\") << '\\n';\n",
                index,
                cpp_vector(first),
                cpp_vector(second),
                index,
                cpp_vector(expected),
                index,
                index,
                index
            );
        }
        (
            "csharp",
            CaseData::AddTwoNumbers {
                first,
                second,
                expected,
            },
        ) => {
            let _ = write!(
                code,
                "bool _ok{} = false; try {{ ListNode _r = new Solution().AddTwoNumbers(Build({}), Build({})); _ok{} = Values(_r).SequenceEqual({}); }} catch {{}} if (_ok{}) _oaPassed++; Console.WriteLine(\"OA_CASE:{}:\" + (_ok{} ? \"PASS\" : \"FAIL\"));\n",
                index,
                csharp_array(first),
                csharp_array(second),
                index,
                csharp_array(expected),
                index,
                index,
                index
            );
        }

        ("python", CaseData::LongestSubstring { input, expected }) => {
            let _ = write!(
                code,
                "try:\n    _r = Solution().lengthOfLongestSubstring({})\n    _ok = isinstance(_r, int) and _r == {}\nexcept BaseException:\n    _ok = False\nif _ok: _oa_passed += 1\nprint('OA_CASE:{}:' + ('PASS' if _ok else 'FAIL'))\n",
                quoted(input),
                expected,
                index
            );
        }
        ("javascript", CaseData::LongestSubstring { input, expected }) => {
            let _ = write!(
                code,
                "var _ok = false; try {{ const _r = lengthOfLongestSubstring({}); _ok = Number.isInteger(_r) && _r === {}; }} catch(e) {{}} if (_ok) _oaPassed++; console.log('OA_CASE:{}:' + (_ok ? 'PASS' : 'FAIL'));\n",
                quoted(input),
                expected,
                index
            );
        }
        ("java", CaseData::LongestSubstring { input, expected }) => {
            let _ = write!(
                code,
                "boolean _ok{} = false; try {{ int _r = new Solution().lengthOfLongestSubstring({}); _ok{} = (_r == {}); }} catch (Throwable ignored) {{}} if (_ok{}) _oaPassed++; System.out.println(\"OA_CASE:{}:\" + (_ok{} ? \"PASS\" : \"FAIL\"));\n",
                index,
                quoted(input),
                index,
                expected,
                index,
                index,
                index
            );
        }
        ("c++", CaseData::LongestSubstring { input, expected }) => {
            let _ = write!(
                code,
                "bool _ok{} = false; try {{ Solution _s; int _r = _s.lengthOfLongestSubstring({}); _ok{} = (_r == {}); }} catch (...) {{}} if (_ok{}) ++_oaPassed; cout << \"OA_CASE:{}:\" << (_ok{} ? \"PASS\" : \"FAIL\") << '\\n';\n",
                index,
                quoted(input),
                index,
                expected,
                index,
                index,
                index
            );
        }
        ("csharp", CaseData::LongestSubstring { input, expected }) => {
            let _ = write!(
                code,
                "bool _ok{} = false; try {{ int _r = new Solution().LengthOfLongestSubstring({}); _ok{} = (_r == {}); }} catch {{}} if (_ok{}) _oaPassed++; Console.WriteLine(\"OA_CASE:{}:\" + (_ok{} ? \"PASS\" : \"FAIL\"));\n",
                index,
                quoted(input),
                index,
                expected,
                index,
                index,
                index
            );
        }
        _ => {}
    }

    code
}

fn build_program(
    language: &str,
    challenge: &str,
    source: &str,
    tests: &[TestCase],
) -> (String, &'static str) {
    let mut code = String::new();

    match language {
        "python" => code.push_str(
            "class ListNode:\n    def __init__(self, val=0, next=None):\n        self.val = val\n        self.next = next\n\n"
        ),
        "javascript" => code.push_str("function ListNode(val, next = null) { this.val = val; this.next = next; }\n"),
        "java" => code.push_str("import java.util.*;\n"),
        "c++" => code.push_str(
            "#include <bits/stdc++.h>\nusing namespace std;\nstruct ListNode { int val; ListNode* next; ListNode(int v) : val(v), next(nullptr) {} };\n"
        ),
        "csharp" => code.push_str("using System;\nusing System.Collections.Generic;\nusing System.Linq;\n"),
        _ => {}
    }

    code.push_str(source);
    code.push('\n');

    match language {
        "java" => code.push_str("class ListNode { int val; ListNode next; ListNode(int v) { val = v; } }\n"),
        "csharp" => code.push_str("public class ListNode { public int val; public ListNode next; public ListNode(int v) { val = v; next = null; } }\n"),
        _ => {}
    }

    match language {
        "python" => {
            code.push_str(
                "\ndef __oa_build(values):\n    dummy = ListNode(0)\n    tail = dummy\n    for value in values:\n        tail.next = ListNode(value)\n        tail = tail.next\n    return dummy.next\n\ndef __oa_values(node):\n    result = []\n    seen = set()\n    while node is not None and len(result) < 102:\n        if id(node) in seen:\n            return ['CYCLE']\n        seen.add(id(node))\n        result.append(int(node.val))\n        node = node.next\n    if node is not None:\n        result.append('TOO_LONG')\n    return result\n\n_oa_passed = 0\n"
            );
            for (i, test) in tests.iter().enumerate() {
                code.push_str(&case_code(language, challenge, &test.data, i));
            }
            let _ = writeln!(
                code,
                "print('OA_DONE:' + str(_oa_passed) + ':{}')",
                tests.len()
            );
            (code, "main.py")
        }
        "javascript" => {
            code.push_str(
                "\nfunction __oaBuild(values) { const d = new ListNode(0); let t = d; for (const v of values) { t.next = new ListNode(v); t = t.next; } return d.next; }\nfunction __oaValues(n) { const r = []; const seen = new Set(); while (n !== null && n !== undefined && r.length < 102) { if (seen.has(n)) return ['CYCLE']; seen.add(n); r.push(Number(n.val)); n = n.next; } if (n !== null && n !== undefined) r.push('TOO_LONG'); return r; }\nlet _oaPassed = 0;\n"
            );
            for (i, test) in tests.iter().enumerate() {
                code.push_str(&case_code(language, challenge, &test.data, i));
            }
            let _ = writeln!(
                code,
                "console.log('OA_DONE:' + _oaPassed + ':{}');",
                tests.len()
            );
            (code, "main.js")
        }
        "java" => {
            code.push_str(
                "\nclass Main {\nstatic ListNode build(int[] a) { ListNode d = new ListNode(0), t = d; for (int v : a) { t.next = new ListNode(v); t = t.next; } return d.next; }\nstatic List<Integer> values(ListNode n) { List<Integer> r = new ArrayList<>(); Set<ListNode> seen = Collections.newSetFromMap(new IdentityHashMap<>()); while (n != null && r.size() < 102) { if (!seen.add(n)) { r.add(-999999); break; } r.add(n.val); n = n.next; } if (n != null) r.add(-999998); return r; }\npublic static void main(String[] args) {\nint _oaPassed = 0;\n"
            );
            for (i, test) in tests.iter().enumerate() {
                code.push_str(&case_code(language, challenge, &test.data, i));
            }
            let _ = writeln!(
                code,
                "System.out.println(\"OA_DONE:\" + _oaPassed + \":{}\");\n}}\n",
                tests.len()
            );
            (code, "Main.java")
        }
        "c++" => {
            code.push_str(
                "\nstatic ListNode* build(vector<int> a) { ListNode d(0), *t = &d; for (int v : a) { t->next = new ListNode(v); t = t->next; } return d.next; }\nstatic vector<int> values(ListNode* n) { vector<int> r; unordered_set<ListNode*> seen; while (n && r.size() < 102) { if (!seen.insert(n).second) { r.push_back(-999999); break; } r.push_back(n->val); n = n->next; } if (n) r.push_back(-999998); return r; }\nint main() {\nint _oaPassed = 0;\n"
            );
            for (i, test) in tests.iter().enumerate() {
                code.push_str(&case_code(language, challenge, &test.data, i));
            }
            let _ = writeln!(
                code,
                "cout << \"OA_DONE:\" << _oaPassed << \":{}\" << endl;\nreturn 0;\n}}\n",
                tests.len()
            );
            (code, "main.cpp")
        }
        "csharp" => {
            code.push_str(
                "\nclass Program {\nstatic ListNode Build(int[] a) { ListNode d = new ListNode(0), t = d; foreach (int v in a) { t.next = new ListNode(v); t = t.next; } return d.next; }\nstatic List<int> Values(ListNode n) { var r = new List<int>(); var seen = new HashSet<ListNode>(); while (n != null && r.Count < 102) { if (!seen.Add(n)) { r.Add(-999999); break; } r.Add(n.val); n = n.next; } if (n != null) r.Add(-999998); return r; }\nstatic void Main() {\nint _oaPassed = 0;\n"
            );
            for (i, test) in tests.iter().enumerate() {
                code.push_str(&case_code(language, challenge, &test.data, i));
            }
            let _ = writeln!(
                code,
                "Console.WriteLine(\"OA_DONE:\" + _oaPassed + \":{}\");\n}}\n",
                tests.len()
            );
            (code, "Main.cs")
        }
        _ => (String::new(), "main.txt"),
    }
}

struct HarnessRun {
    passed: Vec<bool>,
    clean_output: bool,
    wall_time_ms: u64,
    run_error: Option<String>,
}

async fn execute_suite(
    state: &AppState,
    language: &str,
    version: &str,
    challenge: &str,
    source: &str,
    tests: &[TestCase],
) -> Result<HarnessRun, String> {
    let permit = state
        .slots
        .clone()
        .acquire_owned()
        .await
        .map_err(|_| "Execution service is shutting down.".to_string())?;

    let (program, filename) = build_program(language, challenge, source, tests);
    if program.is_empty() {
        drop(permit);
        return Err("Unsupported language.".into());
    }

    let url = format!("{}/api/v2/execute", state.piston_url.trim_end_matches('/'));
    let response = state
        .client
        .post(url)
        .json(&json!({
            "language": language,
            "version": version,
            "files": [{ "name": filename, "content": program }],
            "stdin": "",
            "compile_timeout": 10000,
            "run_timeout": 3000,
            "compile_memory_limit": 536870912,
            "run_memory_limit": 268435456
        }))
        .send()
        .await
        .map_err(|e| format!("Could not contact Piston: {e}"))?;

    let status = response.status();
    let body: Value = response
        .json()
        .await
        .map_err(|e| format!("Piston returned invalid JSON: {e}"))?;
    drop(permit);

    if !status.is_success() {
        return Err(body["message"]
            .as_str()
            .unwrap_or("Piston rejected the execution request.")
            .to_string());
    }

    if let Some(compile) = body.get("compile") {
        if compile["code"].as_i64() != Some(0) || !compile["signal"].is_null() {
            let detail = format!(
                "{}\n{}",
                compile["stderr"].as_str().unwrap_or(""),
                compile["stdout"].as_str().unwrap_or("")
            );
            return Err(format!(
                "Compilation failed: {}",
                detail.trim().chars().take(700).collect::<String>()
            ));
        }
    }

    let run = body
        .get("run")
        .ok_or("Piston did not return a run result.")?;
    let stdout = run["stdout"].as_str().unwrap_or("");
    let stderr = run["stderr"].as_str().unwrap_or("");
    let exit_code = run["code"].as_i64();
    let signal_failed = !run["signal"].is_null();
    let wall_time_ms = run["wall_time"].as_u64().unwrap_or(0);

    let mut passed = vec![false; tests.len()];
    let mut seen = vec![false; tests.len()];

    for line in stdout.lines() {
        if let Some(rest) = line.strip_prefix("OA_CASE:") {
            let mut parts = rest.split(':');
            if let (Some(index), Some(result)) = (parts.next(), parts.next()) {
                if let Ok(index) = index.parse::<usize>() {
                    if index < passed.len() {
                        seen[index] = true;
                        passed[index] = result == "PASS";
                    }
                }
            }
        }
    }

    let clean_output = stdout.lines().all(|line| {
        let line = line.trim();
        line.is_empty() || line.starts_with("OA_CASE:") || line.starts_with("OA_DONE:")
    }) && stderr.trim().is_empty();

    let run_error = if exit_code != Some(0) || signal_failed {
        Some(format!(
            "Execution stopped (exit code: {:?}, signal: {}). {}",
            exit_code,
            run["signal"].as_str().unwrap_or("none"),
            stderr.trim().chars().take(300).collect::<String>()
        ))
    } else if seen.iter().any(|present| !present) {
        Some("Execution returned incomplete test results.".into())
    } else {
        None
    };

    Ok(HarnessRun {
        passed,
        clean_output,
        wall_time_ms,
        run_error,
    })
}

fn client_key(headers: &HeaderMap) -> String {
    headers
        .get("x-forwarded-for")
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.split(',').next())
        .map(str::trim)
        .filter(|v| !v.is_empty())
        .unwrap_or("unknown")
        .to_string()
}



async fn ai_chat(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(request): Json<ChatRequest>,
) -> axum::response::Response {
    let ip = client_key(&headers);

    if !state.limiter.allow(
        format!("ai-chat:{ip}"),
        12,
        Duration::from_secs(60),
    ) {
        return (
            StatusCode::TOO_MANY_REQUESTS,
            Json(json!({
                "error": "You're sending messages too quickly. Please wait a moment."
            })),
        ).into_response();
    }

    if request.messages.is_empty() || request.messages.len() > 10 {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({
                "error": "Invalid conversation. Please start a new message."
            })),
        ).into_response();
    }

    if request.messages.last().map(|m| m.role.as_str()) != Some("user") {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({
                "error": "The conversation must end with your message."
            })),
        ).into_response();
    }

    let system_prompt = r#"You are Pathfinder, the friendly AI guide inside ProApprentice.

Your role is to help learners explore technology careers, apprenticeships, entry routes,
transferable skills, beginner learning plans, CVs, applications and interview preparation.

Use clear, encouraging English. Give practical advice, examples and achievable next steps.
Adapt explanations to the learner's level without being patronising.

Do not invent live vacancies, employer deadlines, salaries, current regulations, eligibility
rules or guaranteed outcomes. When advice depends on a country or region, ask where the
learner is based. Encourage checking official employer and government sources for current
requirements.

Never ask users to share passwords, payment details, full home addresses or sensitive
personal information. Do not claim to represent an employer, college, training provider,
government body, lawyer or financial adviser.

Be supportive and honest. If a question is unrelated to education or careers, answer briefly
and gently guide the conversation back to the learner's goals."#;

    let mut api_messages = vec![
        json!({
            "role": "system",
            "content": system_prompt
        })
    ];

    let mut total_bytes = 0usize;

    for message in &request.messages {
        if message.role != "user" && message.role != "assistant" {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({ "error": "Invalid conversation message." })),
            ).into_response();
        }

        let content = message.content.trim();

        let character_count = content.chars().count();
        let max_characters = if message.role == "user" {
            2000
        } else {
            8000
        };

        if content.is_empty() || character_count > max_characters {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({
                    "error": "Your message or conversation history is too long. Please shorten it and try again."
                })),
            ).into_response();
        }

        total_bytes += content.len();

        if total_bytes > 40000 {
            return (
                StatusCode::PAYLOAD_TOO_LARGE,
                Json(json!({
                    "error": "This conversation is too long. Please start a new chat."
                })),
            ).into_response();
        }

        api_messages.push(json!({
            "role": message.role,
            "content": content
        }));
    }

    let payload = json!({
        "model": OLLAMA_MODEL,
        "messages": api_messages,
        "stream": false,
        "think": false,
        "keep_alive": "10m",
        "options": {
            "temperature": 0.7,
            "num_predict": 1000
        }
    });

    let url = format!(
        "{}/api/chat",
        state.ollama_url.trim_end_matches('/')
    );

    let upstream = match state.ollama_client
        .post(url)
        .json(&payload)
        .send()
        .await
    {
        Ok(response) => response,
        Err(error) => {
            tracing::warn!("Could not connect to local Ollama: {error}");
            return (
                StatusCode::BAD_GATEWAY,
                Json(json!({
                    "error": "Pathfinder couldn't reach the local AI model. Please try again."
                })),
            ).into_response();
        }
    };

    if !upstream.status().is_success() {
        let status = upstream.status();
        tracing::warn!("Ollama returned HTTP status {status}");

        return (
            StatusCode::BAD_GATEWAY,
            Json(json!({
                "error": "The local AI model returned an error. Please try again shortly."
            })),
        ).into_response();
    }

    let result: Value = match upstream.json().await {
        Ok(data) => data,
        Err(error) => {
            tracing::warn!("Could not read Ollama response: {error}");
            return (
                StatusCode::BAD_GATEWAY,
                Json(json!({
                    "error": "Pathfinder received an invalid local AI response."
                })),
            ).into_response();
        }
    };

    let Some(reply) = result
        .pointer("/message/content")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|reply| !reply.is_empty())
    else {
        return (
            StatusCode::BAD_GATEWAY,
            Json(json!({
                "error": "Pathfinder couldn't generate a reply. Please try again."
            })),
        ).into_response();
    };

    Json(json!({
        "reply": reply,
        "mode": "ai",
        "model": OLLAMA_MODEL
    })).into_response()
}



fn calculate_career_scores(answers: &[usize]) -> Value {
    // Category positions:
    // 0 software, 1 cybersecurity, 2 data/AI,
    // 3 infrastructure/cloud, 4 UX/product, 5 business/technology.
    let mut scores = [0_u32; 6];

    for (question, &answer) in answers.iter().enumerate() {
        let signals: &[(usize, u32)] = match (question, answer) {
            // Q1: initial technology interests
            (0, 0) => &[(2, 3), (0, 1)],
            (0, 1) => &[(1, 3)],
            (0, 2) => &[(0, 3)],

            // Q2: activities
            (1, 0) => &[(0, 3), (4, 1)],
            (1, 1) => &[(1, 3), (3, 1)],
            (1, 2) => &[(2, 3), (5, 1)],

            // Q3: working preferences
            (2, 0) => &[(0, 1), (1, 1), (2, 1), (3, 1)],
            (2, 1) => &[(0, 1), (4, 2), (5, 1)],
            (2, 2) => &[(3, 2), (5, 2)],

            // Q4: preferred challenges
            (3, 0) => &[(0, 2), (2, 2), (1, 1)],
            (3, 1) => &[(3, 3)],
            (3, 2) => &[(4, 3), (0, 1)],

            // Q5: career motivation
            (4, 0) => &[(0, 2), (2, 2), (4, 1)],
            (4, 1) => &[(1, 3)],
            (4, 2) => &[(2, 2), (5, 2), (3, 1)],

            // Q6: Wi-Fi troubleshooting
            (5, 0) => &[(3, 3)],
            (5, 1) => &[(1, 3)],
            (5, 2) => &[(2, 2), (5, 1)],

            // Q7: explaining technology
            (6, 0) => &[(3, 2), (5, 1)],
            (6, 1) => &[(2, 3), (5, 1)],
            (6, 2) => &[(5, 3), (4, 1)],
            (6, 3) => &[(0, 2), (1, 1), (3, 1)],

            // Q8: learning preferences
            (7, 0) => &[(3, 3)],
            (7, 1) => &[(0, 3), (4, 1)],
            (7, 2) => &[(1, 3)],

            // Q9: pressure
            (8, 0) => &[(3, 3), (1, 1)],
            (8, 1) => &[(1, 3), (2, 1)],
            (8, 2) => &[(5, 2), (4, 1)],

            // Q10: spreadsheets
            (9, 0) => &[(2, 3)],
            (9, 1) => &[(5, 3)],
            (9, 2) => &[(0, 3)],

            // "Not sure" answers contribute no directional score.
            _ => &[],
        };

        for &(category, points) in signals {
            scores[category] += points;
        }
    }

    json!({
        "software_development": scores[0],
        "cybersecurity": scores[1],
        "data_and_ai": scores[2],
        "it_infrastructure_and_cloud": scores[3],
        "ux_and_product_design": scores[4],
        "business_and_technology": scores[5]
    })
}


async fn career_assessment(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(request): Json<CareerAssessmentRequest>,
) -> axum::response::Response {
    let ip = client_key(&headers);

    if !state.limiter.allow(
        format!("career-assessment:{ip}"),
        5,
        Duration::from_secs(600),
    ) {
        return (
            StatusCode::TOO_MANY_REQUESTS,
            Json(json!({
                "error": "Too many assessment attempts. Please wait before trying again."
            })),
        ).into_response();
    }

    if request.answers.len() != 10 {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({
                "error": "The assessment requires exactly ten answers."
            })),
        ).into_response();
    }

    for (index, &answer) in request.answers.iter().enumerate() {
        if answer >= CAREER_QUESTION_OPTIONS[index].len() {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({
                    "error": format!("Invalid answer for question {}.", index + 1)
                })),
            ).into_response();
        }
    }

    let score_profile = calculate_career_scores(&request.answers);

    let selected_answers: Vec<Value> = request.answers
        .iter()
        .enumerate()
        .map(|(index, &answer)| {
            json!({
                "question_number": index + 1,
                "question": CAREER_QUESTION_TEXT[index],
                "selected_answer": CAREER_QUESTION_OPTIONS[index][answer]
            })
        })
        .collect();

    let assessment_data = json!({
        "selected_answers": selected_answers,
        "career_interest_scores": score_profile
    });

    let assessment_text =
        serde_json::to_string_pretty(&assessment_data).unwrap_or_default();

    let system_prompt = r#"You are Pathfinder, ProApprentice's technology career guidance specialist.

Analyse the learner's ten assessment answers and the accompanying career-interest scores.

The six career families are:
1. Software development: software engineer, web developer, application developer.
2. Cybersecurity: security analyst, security engineer, incident responder.
3. Data and AI: data analyst, data scientist, machine learning engineer.
4. IT infrastructure and cloud: IT support specialist, network engineer, cloud engineer.
5. UX and product design: UX designer, UI designer, product designer.
6. Business and technology: business analyst, technology consultant, product analyst.

Use both the actual answers and the scores. Scores are directional signals, not a validated psychological test, a measure of intelligence, or proof of ability. Do not simply choose the highest score without considering the full answer pattern.

Recommend realistic entry-level career paths. Explain how particular answers support each recommendation. The primary match must be the strongest overall recommendation. The alternative_matches must contain different career titles from the primary match: NEVER repeat the primary career as an alternative, and avoid repeating the same alternative title. Prefer alternatives from other career families when the answers support them. Do not invent qualifications, live vacancies, salaries, employer requirements or guaranteed outcomes.

Be encouraging, specific and honest. Give the learner practical beginner-friendly steps. If answers point in different directions, acknowledge that and explain why more than one path could be worth exploring.

Return only the JSON object matching the supplied schema. Do not add Markdown fences or text outside the JSON."#;

    let response_schema = json!({
        "type": "object",
        "additionalProperties": false,
        "properties": {
            "headline": { "type": "string" },
            "summary": { "type": "string" },
            "primary_match": {
                "type": "object",
                "additionalProperties": false,
                "properties": {
                    "career_title": { "type": "string" },
                    "career_family": { "type": "string" },
                    "overview": { "type": "string" },
                    "why_it_may_suit_you": {
                        "type": "array",
                        "items": { "type": "string" },
                        "minItems": 2,
                        "maxItems": 4
                    },
                    "skills_to_explore": {
                        "type": "array",
                        "items": { "type": "string" },
                        "minItems": 3,
                        "maxItems": 5
                    },
                    "starter_project": { "type": "string" }
                },
                "required": [
                    "career_title",
                    "career_family",
                    "overview",
                    "why_it_may_suit_you",
                    "skills_to_explore",
                    "starter_project"
                ]
            },
            "alternative_matches": {
                "type": "array",
                "minItems": 2,
                "maxItems": 3,
                "items": {
                    "type": "object",
                    "additionalProperties": false,
                    "properties": {
                        "career_title": { "type": "string" },
                        "career_family": { "type": "string" },
                        "why_explore_it": { "type": "string" }
                    },
                    "required": [
                        "career_title",
                        "career_family",
                        "why_explore_it"
                    ]
                }
            },
            "strengths_to_build": {
                "type": "array",
                "items": { "type": "string" },
                "minItems": 2,
                "maxItems": 4
            },
            "next_steps": {
                "type": "array",
                "items": { "type": "string" },
                "minItems": 3,
                "maxItems": 5
            },
            "guidance_note": { "type": "string" }
        },
        "required": [
            "headline",
            "summary",
            "primary_match",
            "alternative_matches",
            "strengths_to_build",
            "next_steps",
            "guidance_note"
        ]
    });

    let payload = json!({
        "model": OLLAMA_MODEL,
        "messages": [
            {
                "role": "system",
                "content": system_prompt
            },
            {
                "role": "user",
                "content": format!(
                    "Analyse this completed career assessment:\n\n{}",
                    assessment_text
                )
            }
        ],
        "format": response_schema,
        "stream": false,
        "think": false,
        "keep_alive": "10m",
        "options": {
            "temperature": 0.2,
            "num_predict": 1400
        }
    });

    let url = format!(
        "{}/api/chat",
        state.ollama_url.trim_end_matches('/')
    );

    let upstream = match state.ollama_client
        .post(url)
        .json(&payload)
        .send()
        .await
    {
        Ok(response) => response,
        Err(error) => {
            tracing::warn!("Career assessment could not connect to Ollama: {error}");
            return (
                StatusCode::BAD_GATEWAY,
                Json(json!({
                    "error": "Pathfinder could not reach the local AI model. Please try again."
                })),
            ).into_response();
        }
    };

    if !upstream.status().is_success() {
        let status = upstream.status();
        tracing::warn!("Ollama career assessment returned HTTP {status}");
        return (
            StatusCode::BAD_GATEWAY,
            Json(json!({
                "error": "The career recommendation service returned an error. Please try again."
            })),
        ).into_response();
    }

    let result: Value = match upstream.json().await {
        Ok(data) => data,
        Err(error) => {
            tracing::warn!("Invalid Ollama career assessment response: {error}");
            return (
                StatusCode::BAD_GATEWAY,
                Json(json!({
                    "error": "Pathfinder received an invalid assessment response."
                })),
            ).into_response();
        }
    };

    let Some(content) = result
        .pointer("/message/content")
        .and_then(Value::as_str)
    else {
        return (
            StatusCode::BAD_GATEWAY,
            Json(json!({
                "error": "Pathfinder could not create your career report."
            })),
        ).into_response();
    };

    let report: Value = match serde_json::from_str::<Value>(content) {
        Ok(report) if report.is_object() => report,
        Ok(_) => {
            return (
                StatusCode::BAD_GATEWAY,
                Json(json!({ "error": "Pathfinder returned an invalid career report." })),
            ).into_response();
        }
        Err(error) => {
            tracing::warn!("Could not parse structured career report: {error}");
            return (
                StatusCode::BAD_GATEWAY,
                Json(json!({
                    "error": "Pathfinder could not format the career report. Please try again."
                })),
            ).into_response();
        }
    };

    Json(json!({
        "mode": "ai",
        "model": OLLAMA_MODEL,
        "career_scores": score_profile,
        "report": report
    })).into_response()
}


fn too_many_requests() -> axum::response::Response {
    (
        StatusCode::TOO_MANY_REQUESTS,
        Json(json!({ "message": "Too many coding requests. Please try again shortly." })),
    )
        .into_response()
}

async fn health(State(state): State<AppState>) -> impl IntoResponse {
    let url = format!("{}/api/v2/runtimes", state.piston_url.trim_end_matches('/'));

    match state.client.get(url).send().await {
        Ok(response) if response.status().is_success() => {
            let runtimes: Vec<Value> = response.json().await.unwrap_or_default();
            Json(json!({
                "ok": true,
                "service": "ProApprentice Coding API",
                "piston": "connected",
                "runtimeCount": runtimes.len()
            }))
            .into_response()
        }
        _ => (
            StatusCode::BAD_GATEWAY,
            Json(json!({
                "ok": false,
                "service": "ProApprentice Coding API",
                "piston": "unavailable"
            })),
        )
            .into_response(),
    }
}

async fn languages(State(state): State<AppState>) -> impl IntoResponse {
    let url = format!("{}/api/v2/runtimes", state.piston_url.trim_end_matches('/'));

    let response = match state.client.get(url).send().await {
        Ok(r) => r,
        Err(e) => {
            return (
                StatusCode::BAD_GATEWAY,
                Json(json!({ "message": format!("Cannot reach Piston: {e}") })),
            )
                .into_response();
        }
    };

    let runtimes: Vec<Value> = match response.json().await {
        Ok(r) => r,
        Err(e) => {
            return (
                StatusCode::BAD_GATEWAY,
                Json(json!({ "message": format!("Invalid Piston response: {e}") })),
            )
                .into_response();
        }
    };

    let required = [
        ("Python", "python"),
        ("JavaScript", "javascript"),
        ("Java", "java"),
        ("C++", "c++"),
        ("C#", "csharp"),
    ];

    let available: Vec<Value> = required
        .iter()
        .map(|(name, id)| {
            let runtime = runtimes.iter().find(|r| r["language"] == *id);
            json!({
                "name": name,
                "id": id,
                "ready": runtime.is_some(),
                "version": runtime.and_then(|r| r["version"].as_str())
            })
        })
        .collect();

    let all_ready = available.iter().all(|v| v["ready"] == true);
    Json(json!({ "languages": available, "allReady": all_ready })).into_response()
}

async fn run_code(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(request): Json<RunRequest>,
) -> axum::response::Response {
    let ip = client_key(&headers);
    if !state
        .limiter
        .allow(format!("run:{ip}"), 30, Duration::from_secs(60))
    {
        return too_many_requests();
    }

    if request.source_code.len() > 30_000 {
        return (
            StatusCode::PAYLOAD_TOO_LARGE,
            Json(json!({ "message": "Source code is too large (30 KB maximum)." })),
        )
            .into_response();
    }

    let Some((language, version)) = language_info(&request.language) else {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "message": "Unsupported programming language." })),
        )
            .into_response();
    };

    let Some(all_tests) = tests_for(&request.challenge_id) else {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "message": "Unknown coding challenge." })),
        )
            .into_response();
    };

    let visible: Vec<TestCase> = all_tests.into_iter().take(3).collect();

    match execute_suite(
        &state,
        language,
        version,
        &request.challenge_id,
        &request.source_code,
        &visible,
    )
    .await
    {
        Ok(result) => {
            let passed = result.passed.iter().filter(|p| **p).count();
            let tests: Vec<Value> = visible
                .iter()
                .zip(result.passed.iter())
                .map(|(test, passed)| json!({ "name": test.label, "passed": passed }))
                .collect();

            let message = if let Some(error) = result.run_error {
                format!(
                    "{} of {} visible samples passed. {}",
                    passed,
                    visible.len(),
                    error
                )
            } else {
                format!("{} of {} visible samples passed.", passed, visible.len())
            };

            Json(json!({
                "message": message,
                "tests": tests,
                "passedTests": passed,
                "totalTests": visible.len(),
                "wallTimeMs": result.wall_time_ms
            }))
            .into_response()
        }
        Err(error) => Json(json!({
            "message": error,
            "tests": visible.iter().map(|t| json!({
                "name": t.label,
                "passed": false
            })).collect::<Vec<_>>(),
            "passedTests": 0,
            "totalTests": visible.len()
        }))
        .into_response(),
    }
}

fn score_result(tests: &[TestCase], result: &HarnessRun) -> (f64, usize, String) {
    let mut core_total = 0usize;
    let mut core_pass = 0usize;
    let mut edge_total = 0usize;
    let mut edge_pass = 0usize;
    let mut performance_total = 0usize;
    let mut performance_pass = 0usize;

    for (test, passed) in tests.iter().zip(result.passed.iter()) {
        match test.tier {
            Tier::Core => {
                core_total += 1;
                if *passed {
                    core_pass += 1;
                }
            }
            Tier::Edge => {
                edge_total += 1;
                if *passed {
                    edge_pass += 1;
                }
            }
            Tier::Performance => {
                performance_total += 1;
                if *passed {
                    performance_pass += 1;
                }
            }
        }
    }

    let correctness = if core_total == 0 {
        0.0
    } else {
        4.0 * core_pass as f64 / core_total as f64
    };
    let edge_marks = if edge_total == 0 {
        0.0
    } else {
        2.0 * edge_pass as f64 / edge_total as f64
    };
    let efficiency = if performance_total == 0 {
        0.0
    } else {
        3.0 * performance_pass as f64 / performance_total as f64
    };
    let quality = if result.clean_output && result.run_error.is_none() {
        1.0
    } else {
        0.0
    };

    let score = ((correctness + edge_marks + efficiency + quality) * 2.0).round() / 2.0;
    let passed_total = result.passed.iter().filter(|p| **p).count();

    let summary = format!(
        "Correctness {correctness:.1}/4 · Edge cases {edge_marks:.1}/2 · Performance {efficiency:.1}/3 · Clean output {quality:.0}/1. Runtime: {} ms.",
        result.wall_time_ms
    );

    (score, passed_total, summary)
}

async fn evaluate(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(request): Json<EvaluateRequest>,
) -> axum::response::Response {
    let ip = client_key(&headers);
    if !state
        .limiter
        .allow(format!("evaluate:{ip}"), 12, Duration::from_secs(600))
    {
        return too_many_requests();
    }

    let Some((language, version)) = language_info(&request.language) else {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "message": "Unsupported programming language." })),
        )
            .into_response();
    };

    if request.challenges.len() != 3 {
        return (
            StatusCode::BAD_REQUEST,
            Json(json!({ "message": "Exactly three coding challenges must be submitted." })),
        )
            .into_response();
    }

    let required = ["two-sum", "add-two-numbers", "longest-substring"];
    let mut scores = Vec::new();

    for challenge_id in required {
        let Some(submission) = request
            .challenges
            .iter()
            .find(|item| item.challenge_id == challenge_id)
        else {
            return (
                StatusCode::BAD_REQUEST,
                Json(json!({ "message": format!("Missing submission for {challenge_id}.") })),
            )
                .into_response();
        };

        if submission.source_code.len() > 30_000 {
            return (
                StatusCode::PAYLOAD_TOO_LARGE,
                Json(json!({ "message": "A source file is too large (30 KB maximum)." })),
            )
                .into_response();
        }

        let tests = tests_for(challenge_id).expect("known challenge");

        if submission.source_code.trim().is_empty() {
            scores.push(json!({
                "challengeId": challenge_id,
                "score": 0,
                "summary": "No solution was submitted.",
                "passedTests": 0,
                "totalTests": tests.len()
            }));
            continue;
        }

        match execute_suite(&state, language, version, challenge_id, &submission.source_code, &tests).await {
            Ok(result) => {
                let (score, passed, mut summary) = score_result(&tests, &result);
                if let Some(error) = result.run_error {
                    summary.push_str(&format!(
                        " Execution warning: {}",
                        error.chars().take(250).collect::<String>()
                    ));
                }

                scores.push(json!({
                    "challengeId": challenge_id,
                    "score": score,
                    "summary": summary,
                    "passedTests": passed,
                    "totalTests": tests.len()
                }));
            }
            Err(_error) => scores.push(json!({
                "challengeId": challenge_id,
                "score": 0,
                "summary": "Compilation or execution failed. No marks were awarded for this challenge.",
                "passedTests": 0,
                "totalTests": tests.len()
            })),
        }
    }

    let total: f64 = scores
        .iter()
        .map(|item| item["score"].as_f64().unwrap_or(0.0))
        .sum();

    Json(json!({
        "message": "Final evaluation completed.",
        "scores": scores,
        "totalScore": total,
        "maxScore": 30,
        "autoSubmitted": request.auto_submitted
    }))
    .into_response()
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    tracing_subscriber::fmt()
        .with_env_filter(
            EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info")),
        )
        .init();

    let piston_url =
        std::env::var("PISTON_URL").unwrap_or_else(|_| "http://192.168.122.158:2000".into());

    let ollama_url = std::env::var("OLLAMA_URL")
        .unwrap_or_else(|_| "http://127.0.0.1:11434".into());

    let bind_address: SocketAddr = std::env::var("BIND_ADDR")
        .unwrap_or_else(|_| "172.17.0.1:38080".into())
        .parse()?;

    let client = Client::builder()
        .connect_timeout(Duration::from_secs(5))
        .timeout(Duration::from_secs(25))
        .build()?;

    let ollama_client = Client::builder()
        .connect_timeout(Duration::from_secs(5))
        .timeout(Duration::from_secs(180))
        .build()?;

    let state = AppState {
        client,
        piston_url,
        ollama_url,
        ollama_client,
        slots: Arc::new(Semaphore::new(2)),
        limiter: Arc::new(RateLimiter::default()),
    };

    let app = Router::new()
        .route("/api/ai/chat", post(ai_chat))
        .route("/api/ai/careers-assessment", post(career_assessment))
        .route("/api/coding/health", get(health))
        .route("/api/coding/languages", get(languages))
        .route("/api/coding/run", post(run_code))
        .route("/api/coding/evaluate", post(evaluate))
        .layer(DefaultBodyLimit::max(100_000))
        .with_state(state);

    let listener = tokio::net::TcpListener::bind(bind_address).await?;
    tracing::info!("ProApprentice Coding API listening on {bind_address}");

    axum::serve(listener, app).await?;
    Ok(())
}
