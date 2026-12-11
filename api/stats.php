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

function calcAcademicSampleStats(array $values): array {
    $n = count($values);
    if ($n === 0) {
        return ['mean' => 0.0, 'sd' => 0.0, 'min' => null, 'max' => null, 'n' => 0];
    }
    $sum = array_sum($values);
    $mean = $sum / $n;
    $sd = 0.0;
    if ($n > 1) {
        $sumSq = 0.0;
        foreach ($values as $v) {
            $diff = $v - $mean;
            $sumSq += $diff * $diff;
        }
        $sd = sqrt($sumSq / ($n - 1));
    }
    return [
        'mean' => round($mean, 2),
        'sd' => round($sd, 2),
        'min' => round((float)min($values), 2),
        'max' => round((float)max($values), 2),
        'n' => $n
    ];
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

    // Total responses & collection period
    $stmt = $pdo->prepare("SELECT COUNT(*) as c, MIN(submitted_at) as first_submitted_at, MAX(submitted_at) as last_submitted_at FROM responses WHERE survey_id = ?");
    $stmt->execute([$id]);
    $respMeta = $stmt->fetch();
    $stats['total_responses'] = (int)($respMeta['c'] ?? 0);
    $stats['collection_period'] = [
        'first_submitted_at' => $respMeta['first_submitted_at'] ?? null,
        'last_submitted_at' => $respMeta['last_submitted_at'] ?? null
    ];

    // Survey sections overview (for academic instrument description)
    $stmtSecOverview = $pdo->prepare("SELECT ss.id, ss.title, ss.section_type, ss.sort_order,
        COUNT(q.id) AS question_count,
        SUM(CASE WHEN q.question_type = 'rating' THEN 1 ELSE 0 END) AS rating_count,
        SUM(CASE WHEN q.question_type IN ('radio', 'dropdown', 'checkbox') THEN 1 ELSE 0 END) AS choice_count,
        SUM(CASE WHEN q.question_type = 'text' THEN 1 ELSE 0 END) AS text_count
        FROM survey_sections ss
        LEFT JOIN survey_questions q ON q.section_id = ss.id
        WHERE ss.survey_id = ?
        GROUP BY ss.id, ss.title, ss.section_type, ss.sort_order
        ORDER BY ss.sort_order ASC, ss.id ASC");
    $stmtSecOverview->execute([$id]);
    $stats['sections_overview'] = array_map(static function ($row) {
        return [
            'id' => (int)$row['id'],
            'title' => (string)$row['title'],
            'section_type' => (string)$row['section_type'],
            'sort_order' => (int)$row['sort_order'],
            'question_count' => (int)$row['question_count'],
            'rating_count' => (int)$row['rating_count'],
            'choice_count' => (int)$row['choice_count'],
            'text_count' => (int)$row['text_count']
        ];
    }, $stmtSecOverview->fetchAll());

    // Overall avg
    $stmt = $pdo->prepare("SELECT AVG(ra.rating_value) as a FROM response_answers ra JOIN responses r ON ra.response_id = r.id WHERE r.survey_id = ? AND ra.rating_value IS NOT NULL");
    $stmt->execute([$id]);
    $stats['avg_rating'] = round((float)($stmt->fetch()['a'] ?? 0), 2);

    // Avg per question (ordered by section sort_order then question sort_order, using Sample S.D. consistent with SPSS)
    $stmt = $pdo->prepare("SELECT q.id, q.section_id, q.question_text, q.question_description,
        ss.title AS section_title, ss.sort_order AS section_sort_order,
        ROUND(AVG(ra.rating_value), 2) as avg_rating,
        COUNT(ra.rating_value) as count,
        MIN(ra.rating_value) as min_rating,
        MAX(ra.rating_value) as max_rating,
        COALESCE(ROUND(STDDEV_SAMP(ra.rating_value), 2), 0) as std_dev,
        COALESCE(SUM(CASE WHEN ra.rating_value = 5 THEN 1 ELSE 0 END), 0) as count_5,
        COALESCE(SUM(CASE WHEN ra.rating_value = 4 THEN 1 ELSE 0 END), 0) as count_4,
        COALESCE(SUM(CASE WHEN ra.rating_value = 3 THEN 1 ELSE 0 END), 0) as count_3,
        COALESCE(SUM(CASE WHEN ra.rating_value = 2 THEN 1 ELSE 0 END), 0) as count_2,
        COALESCE(SUM(CASE WHEN ra.rating_value = 1 THEN 1 ELSE 0 END), 0) as count_1
        FROM survey_questions q
        JOIN survey_sections ss ON q.section_id = ss.id
        LEFT JOIN response_answers ra ON q.id = ra.question_id AND ra.rating_value IS NOT NULL
        WHERE ss.survey_id = ? AND q.question_type = 'rating'
        GROUP BY q.id, q.section_id, q.question_text, q.question_description, ss.id, ss.title, ss.sort_order, q.sort_order
        ORDER BY ss.sort_order ASC, ss.id ASC, q.sort_order ASC, q.id ASC");
    $stmt->execute([$id]);
    $rawQuestions = $stmt->fetchAll();
    $stats['questions'] = array_map(static function ($q) {
        $cnt = (int)($q['count'] ?? 0);
        $c5 = (int)($q['count_5'] ?? 0);
        $c4 = (int)($q['count_4'] ?? 0);
        $c3 = (int)($q['count_3'] ?? 0);
        $c2 = (int)($q['count_2'] ?? 0);
        $c1 = (int)($q['count_1'] ?? 0);
        return [
            'id' => (int)$q['id'],
            'section_id' => (int)$q['section_id'],
            'section_title' => (string)$q['section_title'],
            'question_text' => (string)$q['question_text'],
            'question_description' => (string)($q['question_description'] ?? ''),
            'avg_rating' => $q['avg_rating'] !== null ? round((float)$q['avg_rating'], 2) : 0,
            'count' => $cnt,
            'min_rating' => $q['min_rating'] !== null ? (int)$q['min_rating'] : null,
            'max_rating' => $q['max_rating'] !== null ? (int)$q['max_rating'] : null,
            'std_dev' => $q['std_dev'] !== null ? round((float)$q['std_dev'], 2) : 0,
            'rating_counts' => ['5' => $c5, '4' => $c4, '3' => $c3, '2' => $c2, '1' => $c1],
            'top2_percent' => $cnt > 0 ? round((($c5 + $c4) / $cnt) * 100, 1) : 0
        ];
    }, $rawQuestions);

    // Rating distribution
    $stmt = $pdo->prepare("SELECT ra.rating_value, COUNT(*) as count
        FROM response_answers ra
        JOIN responses r ON ra.response_id = r.id
        WHERE r.survey_id = ? AND ra.rating_value IS NOT NULL
        GROUP BY ra.rating_value ORDER BY ra.rating_value DESC");
    $stmt->execute([$id]);
    $distribution = ['5' => 0, '4' => 0, '3' => 0, '2' => 0, '1' => 0];
    foreach ($stmt->fetchAll() as $row) {
        $key = (string)$row['rating_value'];
        $distribution[$key] = (int)$row['count'];
    }
    $stats['distribution'] = $distribution;

    // Academic summary: section-level stats (respondent composite Mean & Sample S.D.), overall composite S.D., and Cronbach's Alpha
    $stmtRatings = $pdo->prepare("SELECT ra.response_id, ra.question_id, q.section_id, ra.rating_value
        FROM response_answers ra
        JOIN survey_questions q ON ra.question_id = q.id
        JOIN survey_sections ss ON q.section_id = ss.id
        JOIN responses r ON ra.response_id = r.id
        WHERE r.survey_id = ? AND q.question_type = 'rating' AND ra.rating_value IS NOT NULL");
    $stmtRatings->execute([$id]);

    $respAllRatings = [];
    $respSectionRatings = [];
    $respQuestionMatrix = [];
    $allPooledRatings = [];
    foreach ($stmtRatings->fetchAll() as $rRow) {
        $rid = (int)$rRow['response_id'];
        $qid = (int)$rRow['question_id'];
        $sid = (int)$rRow['section_id'];
        $val = (float)$rRow['rating_value'];
        $respAllRatings[$rid][] = $val;
        $respSectionRatings[$sid][$rid][] = $val;
        $respQuestionMatrix[$rid][$qid] = $val;
        $allPooledRatings[] = $val;
    }

    $overallRespMeans = [];
    foreach ($respAllRatings as $vals) {
        if (!empty($vals)) {
            $overallRespMeans[] = array_sum($vals) / count($vals);
        }
    }
    $overallCompStats = calcAcademicSampleStats($overallRespMeans);
    $pooledStats = calcAcademicSampleStats($allPooledRatings);

    // Group questions into rating_sections with per-section composite mean & sample S.D.
    $ratingSectionsMap = [];
    foreach ($stats['questions'] as $qItem) {
        $sid = $qItem['section_id'];
        if (!isset($ratingSectionsMap[$sid])) {
            $secRespMeans = [];
            if (!empty($respSectionRatings[$sid])) {
                foreach ($respSectionRatings[$sid] as $vals) {
                    if (!empty($vals)) {
                        $secRespMeans[] = array_sum($vals) / count($vals);
                    }
                }
            }
            $secStats = calcAcademicSampleStats($secRespMeans);
            $ratingSectionsMap[$sid] = [
                'section_id' => $sid,
                'section_title' => $qItem['section_title'],
                'avg_rating' => $secStats['mean'],
                'std_dev' => $secStats['sd'],
                'min_rating' => $secStats['min'],
                'max_rating' => $secStats['max'],
                'respondent_count' => $secStats['n'],
                'item_count' => 0,
                'questions' => []
            ];
        }
        $ratingSectionsMap[$sid]['questions'][] = $qItem;
        $ratingSectionsMap[$sid]['item_count']++;
    }
    $stats['rating_sections'] = array_values($ratingSectionsMap);

    // Cronbach's Alpha (complete-case listwise, matching SPSS RELIABILITY)
    $ratingQuestionIds = array_map(static fn($q) => (int)$q['id'], $stats['questions']);
    $kItems = count($ratingQuestionIds);
    $cronbachAlpha = null;
    $cronbachCompleteN = 0;

    if ($kItems >= 2 && count($respQuestionMatrix) >= 2) {
        $completeRows = [];
        foreach ($respQuestionMatrix as $qMap) {
            $row = [];
            $isComplete = true;
            foreach ($ratingQuestionIds as $qid) {
                if (!isset($qMap[$qid])) {
                    $isComplete = false;
                    break;
                }
                $row[] = $qMap[$qid];
            }
            if ($isComplete) {
                $completeRows[] = $row;
            }
        }
        $cronbachCompleteN = count($completeRows);
        if ($cronbachCompleteN >= 2) {
            $sumItemVariances = 0.0;
            for ($j = 0; $j < $kItems; $j++) {
                $col = array_column($completeRows, $j);
                $colMean = array_sum($col) / $cronbachCompleteN;
                $sq = 0.0;
                foreach ($col as $v) {
                    $d = $v - $colMean;
                    $sq += $d * $d;
                }
                $sumItemVariances += $sq / ($cronbachCompleteN - 1);
            }
            $totals = array_map('array_sum', $completeRows);
            $totMean = array_sum($totals) / $cronbachCompleteN;
            $totSq = 0.0;
            foreach ($totals as $t) {
                $d = $t - $totMean;
                $totSq += $d * $d;
            }
            $totalVariance = $totSq / ($cronbachCompleteN - 1);
            if ($totalVariance > 1e-12) {
                $alpha = ($kItems / ($kItems - 1)) * (1.0 - ($sumItemVariances / $totalVariance));
                $cronbachAlpha = round($alpha, 3);
            }
        }
    }

    $totalRatingEntries = array_sum($distribution);
    $top2Count = (int)($distribution['5'] ?? 0) + (int)($distribution['4'] ?? 0);
    $stats['academic_summary'] = [
        'overall_mean' => $stats['avg_rating'],
        'overall_composite_mean' => $overallCompStats['mean'],
        'overall_sd' => $overallCompStats['sd'],
        'pooled_sd' => $pooledStats['sd'],
        'respondent_rated_count' => $overallCompStats['n'],
        'rating_item_count' => $kItems,
        'total_rating_entries' => $totalRatingEntries,
        'top2_count' => $top2Count,
        'top2_percent' => $totalRatingEntries > 0 ? round(($top2Count / $totalRatingEntries) * 100, 2) : 0,
        'mean_percent' => round(($stats['avg_rating'] / 5.0) * 100, 2),
        'cronbach_alpha' => $cronbachAlpha,
        'cronbach_n' => $cronbachCompleteN,
        'cronbach_k' => $kItems
    ];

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
    $stmtComments = $pdo->prepare("SELECT q.id AS question_id, ss.title AS section_title, q.question_text, ra.text_value, r.submitted_at
        FROM response_answers ra
        JOIN survey_questions q ON ra.question_id = q.id
        JOIN survey_sections ss ON q.section_id = ss.id
        JOIN responses r ON ra.response_id = r.id
        WHERE r.survey_id = ? AND q.question_type = 'text' AND ra.text_value IS NOT NULL AND TRIM(ra.text_value) != ''
        ORDER BY ss.sort_order ASC, ss.id ASC, q.sort_order ASC, q.id ASC, r.submitted_at DESC");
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
