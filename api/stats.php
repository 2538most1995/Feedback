<?php
// /Applications/MAMP/htdocs/Feedback/api/stats.php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
if ($method !== 'GET') {
    jsonResponse(null, 405, "Method not allowed");
}

$type = $_GET['type'] ?? '';

if ($type !== 'public_report') {
    requireAuth();
}

function generatePublicReportToken(array $survey, string $dbName, string $dbPass): string {
    $secret = getenv('REPORT_SHARE_SECRET') ?: hash('sha256', $dbName . '|' . $dbPass . '|feedback_public_report_v1');
    $payload = 'public-report:' . (int)($survey['id'] ?? 0) . ':' . (string)($survey['created_at'] ?? '');
    return substr(hash_hmac('sha256', $payload, $secret), 0, 20);
}

function buildSurveyStatsPayload(PDO $pdo, int $id, array $survey, bool $isPublic = false): array {
    $stats = [];

    if ($isPublic) {
        $stats['survey'] = [
            'id' => (int)$survey['id'],
            'title' => (string)($survey['title'] ?? ''),
            'category' => (string)($survey['category'] ?? ''),
            'description' => (string)($survey['description'] ?? ''),
            'status' => (string)($survey['status'] ?? ''),
            'created_at' => (string)($survey['created_at'] ?? ''),
            'updated_at' => (string)($survey['updated_at'] ?? '')
        ];
    } else {
        $stats['survey'] = $survey;
    }

    // Total responses
    $stmt = $pdo->prepare("SELECT COUNT(*) as c FROM responses WHERE survey_id = ?");
    $stmt->execute([$id]);
    $stats['total_responses'] = (int)$stmt->fetch()['c'];

    // Overall avg
    $stmt = $pdo->prepare("SELECT AVG(ra.rating_value) as a FROM response_answers ra JOIN responses r ON ra.response_id = r.id WHERE r.survey_id = ? AND ra.rating_value IS NOT NULL");
    $stmt->execute([$id]);
    $stats['avg_rating'] = round((float)$stmt->fetch()['a'], 2);

    // Avg per question
    $stmt = $pdo->prepare("SELECT q.id, q.question_text, 
        ROUND(AVG(ra.rating_value), 2) as avg_rating, 
        COUNT(ra.rating_value) as count,
        MIN(ra.rating_value) as min_rating,
        MAX(ra.rating_value) as max_rating,
        ROUND(STDDEV(ra.rating_value), 2) as std_dev
        FROM survey_questions q 
        LEFT JOIN response_answers ra ON q.id = ra.question_id 
        WHERE q.section_id IN (SELECT id FROM survey_sections WHERE survey_id = ?) AND q.question_type = 'rating'
        GROUP BY q.id, q.question_text
        ORDER BY q.sort_order");
    $stmt->execute([$id]);
    $stats['questions'] = $stmt->fetchAll();

    // Rating distribution
    $stmt = $pdo->prepare("SELECT ra.rating_value, COUNT(*) as count 
        FROM response_answers ra 
        JOIN responses r ON ra.response_id = r.id 
        WHERE r.survey_id = ? AND ra.rating_value IS NOT NULL 
        GROUP BY ra.rating_value ORDER BY ra.rating_value DESC");
    $stmt->execute([$id]);
    $distribution = [];
    foreach ($stmt->fetchAll() as $row) {
        $distribution[(string)$row['rating_value']] = (int)$row['count'];
    }
    $stats['distribution'] = $distribution;

    // Demographics summary
    $stmt = $pdo->prepare("SELECT gender, COUNT(*) as count FROM responses WHERE survey_id = ? AND gender != '' GROUP BY gender");
    $stmt->execute([$id]);
    $stats['gender'] = $stmt->fetchAll();

    $stmt = $pdo->prepare("SELECT age_range, COUNT(*) as count FROM responses WHERE survey_id = ? AND age_range != '' GROUP BY age_range");
    $stmt->execute([$id]);
    $stats['age_range'] = $stmt->fetchAll();

    $stmt = $pdo->prepare("SELECT role, COUNT(*) as count FROM responses WHERE survey_id = ? AND role != '' GROUP BY role");
    $stmt->execute([$id]);
    $stats['role'] = $stmt->fetchAll();

    // Dynamic breakdown for all choice-based questions (Section 1: เพศ, อายุ, อาชีพหลัก, ระดับการศึกษา, กลุ่มเรียน, จำนวนฐาน ฯลฯ)
    $stmtDemoQ = $pdo->prepare("SELECT q.id, q.question_text, q.question_type, q.options_json, ss.title AS section_title, ss.section_type
        FROM survey_questions q
        JOIN survey_sections ss ON q.section_id = ss.id
        WHERE ss.survey_id = ? AND q.question_type IN ('radio', 'dropdown', 'checkbox')
        ORDER BY ss.sort_order ASC, q.sort_order ASC, q.id ASC");
    $stmtDemoQ->execute([$id]);
    $demoQuestions = $stmtDemoQ->fetchAll();

    $stmtDemoAns = $pdo->prepare("SELECT ra.question_id, ra.text_value
        FROM response_answers ra
        JOIN responses r ON ra.response_id = r.id
        WHERE r.survey_id = ? AND ra.text_value IS NOT NULL AND TRIM(ra.text_value) != ''");
    $stmtDemoAns->execute([$id]);
    $answersByQ = [];
    foreach ($stmtDemoAns->fetchAll() as $row) {
        $answersByQ[(int)$row['question_id']][] = trim((string)$row['text_value']);
    }

    $demographicBreakdown = [];
    foreach ($demoQuestions as $dq) {
        $qId = (int)$dq['id'];
        $qText = trim((string)$dq['question_text']);
        $qType = (string)$dq['question_type'];
        $definedOptions = [];
        if (!empty($dq['options_json'])) {
            $decoded = json_decode($dq['options_json'], true);
            if (is_array($decoded)) {
                foreach ($decoded as $opt) {
                    $optStr = trim((string)$opt);
                    if ($optStr !== '' && !in_array($optStr, $definedOptions, true)) {
                        $definedOptions[] = $optStr;
                    }
                }
            }
        }

        $rawValues = $answersByQ[$qId] ?? [];
        $counts = [];
        $totalAnswered = 0;

        if (!empty($rawValues)) {
            $totalAnswered = count($rawValues);
            foreach ($rawValues as $val) {
                if ($qType === 'checkbox') {
                    $parts = array_filter(array_map('trim', explode(',', $val)), function($v) { return $v !== ''; });
                    foreach ($parts as $part) {
                        $counts[$part] = ($counts[$part] ?? 0) + 1;
                    }
                } else {
                    $counts[$val] = ($counts[$val] ?? 0) + 1;
                }
            }
        } else {
            $lowerText = mb_strtolower($qText, 'UTF-8');
            if (mb_strpos($lowerText, 'เพศ') !== false && !empty($stats['gender'])) {
                foreach ($stats['gender'] as $gRow) {
                    $label = trim((string)$gRow['gender']);
                    if ($label !== '') {
                        $c = (int)$gRow['count'];
                        $counts[$label] = $c;
                        $totalAnswered += $c;
                    }
                }
            } elseif (mb_strpos($lowerText, 'อายุ') !== false && !empty($stats['age_range'])) {
                foreach ($stats['age_range'] as $aRow) {
                    $label = trim((string)$aRow['age_range']);
                    if ($label !== '') {
                        $c = (int)$aRow['count'];
                        $counts[$label] = $c;
                        $totalAnswered += $c;
                    }
                }
            } elseif ((mb_strpos($lowerText, 'บทบาท') !== false || mb_strpos($lowerText, 'สถานะ') !== false || mb_strpos($lowerText, 'อาชีพ') !== false) && !empty($stats['role'])) {
                foreach ($stats['role'] as $rRow) {
                    $label = trim((string)$rRow['role']);
                    if ($label !== '') {
                        $c = (int)$rRow['count'];
                        $counts[$label] = $c;
                        $totalAnswered += $c;
                    }
                }
            }
        }

        $items = [];
        $seenLabels = [];
        foreach ($definedOptions as $optLabel) {
            $c = (int)($counts[$optLabel] ?? 0);
            $items[] = [
                'label' => $optLabel,
                'count' => $c,
                'percent' => $totalAnswered > 0 ? round(($c / $totalAnswered) * 100, 1) : 0,
                'is_defined' => true
            ];
            $seenLabels[$optLabel] = true;
        }
        foreach ($counts as $ansLabel => $c) {
            if (!isset($seenLabels[$ansLabel])) {
                $items[] = [
                    'label' => $ansLabel,
                    'count' => (int)$c,
                    'percent' => $totalAnswered > 0 ? round(((int)$c / $totalAnswered) * 100, 1) : 0,
                    'is_defined' => false
                ];
            }
        }

        $demographicBreakdown[] = [
            'id' => $qId,
            'section_title' => (string)$dq['section_title'],
            'section_type' => (string)$dq['section_type'],
            'question_text' => $qText,
            'question_type' => $qType,
            'total_answered' => $totalAnswered,
            'options_count' => count($definedOptions),
            'items' => $items
        ];
    }
    $stats['demographic_questions'] = $demographicBreakdown;

    // Open-ended text comments only (question_type = 'text')
    $stmtComments = $pdo->prepare("SELECT q.id AS question_id, q.question_text, ra.text_value, r.submitted_at
        FROM response_answers ra
        JOIN survey_questions q ON ra.question_id = q.id
        JOIN survey_sections ss ON q.section_id = ss.id
        JOIN responses r ON ra.response_id = r.id
        WHERE r.survey_id = ? AND q.question_type = 'text' AND ra.text_value IS NOT NULL AND TRIM(ra.text_value) != ''
        ORDER BY ss.sort_order ASC, q.sort_order ASC, r.submitted_at DESC");
    $stmtComments->execute([$id]);
    $stats['text_comments'] = $stmtComments->fetchAll();

    if (!$isPublic) {
        // Keep legacy text_responses for admin compatibility
        $stmt = $pdo->prepare("SELECT q.question_text, ra.text_value
            FROM response_answers ra
            JOIN survey_questions q ON ra.question_id = q.id
            JOIN responses r ON ra.response_id = r.id
            WHERE r.survey_id = ? AND ra.text_value IS NOT NULL AND ra.text_value != ''
            ORDER BY r.submitted_at DESC");
        $stmt->execute([$id]);
        $stats['text_responses'] = $stmt->fetchAll();
    }

    return $stats;
}

if ($type === 'overview') {
    $stats = [];
    $stmt = $pdo->query("SELECT COUNT(*) as c FROM surveys");
    $stats['total_surveys'] = (int)$stmt->fetch()['c'];

    $stmt = $pdo->query("SELECT COUNT(*) as c FROM surveys WHERE status = 'published'");
    $stats['published_count'] = (int)$stmt->fetch()['c'];

    $stmt = $pdo->query("SELECT COUNT(*) as c FROM responses");
    $stats['total_responses'] = (int)$stmt->fetch()['c'];

    $stmt = $pdo->query("SELECT AVG(rating_value) as a FROM response_answers WHERE rating_value IS NOT NULL");
    $stats['avg_rating'] = round((float)$stmt->fetch()['a'], 2);

    // Rating distribution for donut chart
    $stmt = $pdo->query("SELECT rating_value, COUNT(*) as count FROM response_answers WHERE rating_value IS NOT NULL GROUP BY rating_value ORDER BY rating_value DESC");
    $distribution = [];
    foreach ($stmt->fetchAll() as $row) {
        $distribution[(string)$row['rating_value']] = (int)$row['count'];
    }
    $stats['rating_distribution'] = $distribution;

    jsonResponse($stats);
} elseif ($type === 'recent_surveys') {
    $stmt = $pdo->query("SELECT s.*, 
        (SELECT COUNT(*) FROM responses WHERE survey_id = s.id) as response_count,
        (SELECT ROUND(AVG(ra.rating_value), 2) FROM response_answers ra JOIN responses r ON ra.response_id = r.id WHERE r.survey_id = s.id AND ra.rating_value IS NOT NULL) as avg_rating
        FROM surveys s ORDER BY created_at DESC LIMIT 5");
    jsonResponse($stmt->fetchAll());
} elseif ($type === 'recent') {
    $stmt = $pdo->query("
        SELECT r.*, s.title as survey_title,
        (SELECT ROUND(AVG(ra.rating_value), 2) FROM response_answers ra WHERE ra.response_id = r.id AND ra.rating_value IS NOT NULL) as avg_rating
        FROM responses r 
        JOIN surveys s ON r.survey_id = s.id 
        ORDER BY r.submitted_at DESC LIMIT 10
    ");
    jsonResponse($stmt->fetchAll());
} elseif ($type === 'survey') {
    $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    if (!$id) jsonResponse(null, 400, "Missing survey ID");

    $stmt = $pdo->prepare("SELECT * FROM surveys WHERE id = ?");
    $stmt->execute([$id]);
    $survey = $stmt->fetch();
    if (!$survey) jsonResponse(null, 404, "ไม่พบแบบประเมินที่ระบุ");

    $stats = buildSurveyStatsPayload($pdo, $id, $survey, false);
    $stats['share_token'] = generatePublicReportToken($survey, (string)($db ?? ''), (string)($pass ?? ''));

    jsonResponse($stats);
} elseif ($type === 'public_report') {
    $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    $token = trim((string)($_GET['token'] ?? ''));

    if (!$id || $token === '') {
        jsonResponse(null, 403, "ลิงก์รายงานไม่ถูกต้องหรือไม่มีรหัสเข้าถึง");
    }

    $stmt = $pdo->prepare("SELECT * FROM surveys WHERE id = ?");
    $stmt->execute([$id]);
    $survey = $stmt->fetch();
    if (!$survey) {
        jsonResponse(null, 404, "ไม่พบแบบประเมินที่ระบุ");
    }

    $expectedToken = generatePublicReportToken($survey, (string)($db ?? ''), (string)($pass ?? ''));
    if (!hash_equals($expectedToken, $token)) {
        jsonResponse(null, 403, "ลิงก์รายงานไม่ถูกต้องหรือไม่มีสิทธิ์เข้าถึง");
    }

    $stats = buildSurveyStatsPayload($pdo, $id, $survey, true);
    jsonResponse($stats);
} elseif ($type === 'export') {
    $id = $_GET['id'] ?? null;
    if (!$id) jsonResponse(null, 400, "Missing survey ID");

    // Fetch survey
    $stmt = $pdo->prepare("SELECT * FROM surveys WHERE id = ?");
    $stmt->execute([$id]);
    $survey = $stmt->fetch();
    if (!$survey) jsonResponse(null, 404, "Survey not found");

    // Fetch rating questions to use as headers
    $stmt = $pdo->prepare("SELECT q.id, q.question_text, q.question_type 
        FROM survey_questions q 
        JOIN survey_sections ss ON q.section_id = ss.id 
        WHERE ss.survey_id = ? 
        ORDER BY ss.sort_order, q.sort_order");
    $stmt->execute([$id]);
    $questions = $stmt->fetchAll();

    // Fetch all responses
    $stmt = $pdo->prepare("SELECT * FROM responses WHERE survey_id = ? ORDER BY submitted_at ASC");
    $stmt->execute([$id]);
    $responses = $stmt->fetchAll();

    $exportData = [];
    foreach ($responses as $r) {
        $row = [
            'ลำดับ' => $r['id'],
            'วันที่ตอบ' => $r['submitted_at'],
            'เพศ' => $r['gender'],
            'อายุ' => $r['age_range'],
            'บทบาท' => $r['role']
        ];

        // Fetch all answers for this response
        $stmtA = $pdo->prepare("SELECT question_id, rating_value, text_value FROM response_answers WHERE response_id = ?");
        $stmtA->execute([$r['id']]);
        $answers = $stmtA->fetchAll();

        $ansMap = [];
        foreach ($answers as $a) {
            $ansMap[$a['question_id']] = $a['rating_value'] !== null ? $a['rating_value'] : $a['text_value'];
        }

        foreach ($questions as $q) {
            $val = $ansMap[$q['id']] ?? '';
            if ($val !== '' || !array_key_exists($q['question_text'], $row) || $row[$q['question_text']] === '') {
                $row[$q['question_text']] = $val;
            }
        }
        $exportData[] = $row;
    }

    // Calculate summary stats
    $summaryStats = [];
    foreach ($questions as $q) {
        if ($q['question_type'] === 'rating') {
            $vals = array_filter(array_column($exportData, $q['question_text']), function($v) { return $v !== '' && $v !== null; });
            if (count($vals) > 0) {
                $avg = array_sum($vals) / count($vals);
                $summaryStats[] = [
                    'question' => $q['question_text'],
                    'avg' => round($avg, 2),
                    'min' => min($vals),
                    'max' => max($vals),
                    'count' => count($vals)
                ];
            }
        }
    }

    jsonResponse([
        'survey' => $survey['title'],
        'data' => $exportData,
        'summary' => $summaryStats,
        'questions' => $questions
    ]);
} else {
    jsonResponse(null, 400, "Invalid stats type. Use: overview, recent, recent_surveys, survey, export");
}
?>
