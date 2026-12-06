<?php
// /Applications/MAMP/htdocs/Feedback/api/responses.php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    // Public endpoint to submit a response
    $input = getJsonInput();
    $survey_id = isset($input['survey_id']) ? (int)$input['survey_id'] : null;
    $answers = $input['answers'] ?? [];
    
    if (!$survey_id) {
        jsonResponse(null, 400, "ไม่พบรหัสแบบประเมิน (Missing survey_id)");
    }
    
    // Check if survey exists and is published (or allow if admin session / preview)
    $stmtCheck = $pdo->prepare("SELECT * FROM surveys WHERE id = ?");
    $stmtCheck->execute([$survey_id]);
    $survey = $stmtCheck->fetch();
    
    if (!$survey) {
        jsonResponse(null, 404, "ไม่พบแบบประเมินที่ระบุ");
    }
    
    $isAdmin = isset($_SESSION['admin_id']);
    if (!$isAdmin && $survey['status'] !== 'published') {
        jsonResponse(null, 403, "แบบประเมินนี้ปิดรับความคิดเห็นแล้ว");
    }
    
    try {
        $pdo->beginTransaction();
        
        $stmt = $pdo->prepare("INSERT INTO responses (survey_id, respondent_name, gender, age_range, role, ip_address, submitted_at) VALUES (?, ?, ?, ?, ?, ?, NOW())");
        $stmt->execute([
            $survey_id,
            trim($input['respondent_name'] ?? ''),
            trim($input['gender'] ?? ''),
            trim($input['age_range'] ?? ''),
            trim($input['role'] ?? ''),
            $_SERVER['REMOTE_ADDR'] ?? ''
        ]);
        $responseId = $pdo->lastInsertId();
        
        if (!empty($answers) && is_array($answers)) {
            $stmtA = $pdo->prepare("INSERT INTO response_answers (response_id, question_id, rating_value, text_value) VALUES (?, ?, ?, ?)");
            foreach ($answers as $ans) {
                if (empty($ans['question_id'])) continue;
                
                $ratingVal = isset($ans['rating_value']) && $ans['rating_value'] !== null ? (int)$ans['rating_value'] : null;
                $textVal = isset($ans['text_value']) && $ans['text_value'] !== null ? trim($ans['text_value']) : null;
                
                $stmtA->execute([
                    $responseId,
                    (int)$ans['question_id'],
                    $ratingVal,
                    $textVal
                ]);
            }
        }
        
        $pdo->commit();
        jsonResponse(['id' => (int)$responseId], 201, "ส่งแบบประเมินเรียบร้อยแล้ว ขอบคุณสำหรับข้อมูล");
    } catch (Exception $e) {
        $pdo->rollBack();
        jsonResponse(null, 500, "เกิดข้อผิดพลาดในการบันทึกข้อมูล: " . $e->getMessage());
    }
} elseif ($method === 'GET') {
    requireAuth();
    
    if (isset($_GET['id'])) {
        $id = (int)$_GET['id'];
        $stmt = $pdo->prepare("SELECT r.*, s.title as survey_title FROM responses r JOIN surveys s ON r.survey_id = s.id WHERE r.id = ?");
        $stmt->execute([$id]);
        $response = $stmt->fetch();
        
        if (!$response) {
            jsonResponse(null, 404, "ไม่พบข้อมูลคำตอบ");
        }
        
        $stmtA = $pdo->prepare("SELECT ra.*, sq.question_text, sq.question_type, ss.title as section_title 
            FROM response_answers ra 
            LEFT JOIN survey_questions sq ON ra.question_id = sq.id 
            LEFT JOIN survey_sections ss ON sq.section_id = ss.id 
            WHERE ra.response_id = ?
            ORDER BY ss.sort_order ASC, sq.sort_order ASC, ra.id ASC");
        $stmtA->execute([$id]);
        $response['answers'] = $stmtA->fetchAll();

        if (isset($_GET['with_schema']) && $_GET['with_schema'] == '1') {
            $stmtSec = $pdo->prepare("SELECT * FROM survey_sections WHERE survey_id = ? ORDER BY sort_order ASC, id ASC");
            $stmtSec->execute([(int)$response['survey_id']]);
            $sections = $stmtSec->fetchAll();

            foreach ($sections as &$section) {
                $stmtQ = $pdo->prepare("SELECT * FROM survey_questions WHERE section_id = ? ORDER BY sort_order ASC, id ASC");
                $stmtQ->execute([(int)$section['id']]);
                $questions = $stmtQ->fetchAll();
                foreach ($questions as &$q) {
                    if (!empty($q['options_json'])) {
                        $decoded = json_decode($q['options_json'], true);
                        $q['options'] = is_array($decoded) ? $decoded : [];
                    } else {
                        $q['options'] = [];
                    }
                }
                $section['questions'] = $questions;
            }
            $response['sections'] = $sections;
        }
        
        jsonResponse($response);
    } elseif (isset($_GET['survey_id'])) {
        $survey_id = (int)$_GET['survey_id'];
        $stmt = $pdo->prepare("SELECT r.*, s.title as survey_title,
            (SELECT AVG(rating_value) FROM response_answers WHERE response_id = r.id AND rating_value IS NOT NULL) as avg_rating
            FROM responses r 
            JOIN surveys s ON r.survey_id = s.id 
            WHERE r.survey_id = ? 
            ORDER BY r.submitted_at DESC");
        $stmt->execute([$survey_id]);
        $rows = $stmt->fetchAll();
        foreach ($rows as &$row) {
            $row['avg_rating'] = $row['avg_rating'] !== null ? round((float)$row['avg_rating'], 2) : null;
        }
        jsonResponse($rows);
    } else {
        // All recent responses
        $stmt = $pdo->query("SELECT r.*, s.title as survey_title,
            (SELECT AVG(rating_value) FROM response_answers WHERE response_id = r.id AND rating_value IS NOT NULL) as avg_rating
            FROM responses r 
            JOIN surveys s ON r.survey_id = s.id 
            ORDER BY r.submitted_at DESC LIMIT 300");
        $rows = $stmt->fetchAll();
        foreach ($rows as &$row) {
            $row['avg_rating'] = $row['avg_rating'] !== null ? round((float)$row['avg_rating'], 2) : null;
        }
        jsonResponse($rows);
    }
} elseif ($method === 'PUT') {
    requireAuth();
    $input = getJsonInput();
    $id = isset($input['id']) ? (int)$input['id'] : (isset($_GET['id']) ? (int)$_GET['id'] : 0);

    if (!$id) {
        jsonResponse(null, 400, "กรุณาระบุรหัสคำตอบที่ต้องการแก้ไข");
    }

    $stmtExist = $pdo->prepare("SELECT * FROM responses WHERE id = ?");
    $stmtExist->execute([$id]);
    $existing = $stmtExist->fetch();

    if (!$existing) {
        jsonResponse(null, 404, "ไม่พบข้อมูลคำตอบที่ระบุ");
    }

    $surveyId = (int)$existing['survey_id'];
    $answers = isset($input['answers']) && is_array($input['answers']) ? $input['answers'] : null;

    try {
        $pdo->beginTransaction();

        $respondentName = array_key_exists('respondent_name', $input) ? trim((string)$input['respondent_name']) : $existing['respondent_name'];
        $gender = array_key_exists('gender', $input) ? trim((string)$input['gender']) : $existing['gender'];
        $ageRange = array_key_exists('age_range', $input) ? trim((string)$input['age_range']) : $existing['age_range'];
        $role = array_key_exists('role', $input) ? trim((string)$input['role']) : $existing['role'];

        $stmtUpdRes = $pdo->prepare("UPDATE responses SET respondent_name = ?, gender = ?, age_range = ?, role = ? WHERE id = ?");
        $stmtUpdRes->execute([$respondentName, $gender, $ageRange, $role, $id]);

        if ($answers !== null) {
            // Load valid questions for this survey
            $stmtValidQ = $pdo->prepare("SELECT q.id, q.question_type
                FROM survey_questions q
                JOIN survey_sections ss ON q.section_id = ss.id
                WHERE ss.survey_id = ?");
            $stmtValidQ->execute([$surveyId]);
            $validQuestions = [];
            foreach ($stmtValidQ->fetchAll() as $vq) {
                $validQuestions[(int)$vq['id']] = $vq['question_type'];
            }

            // Load existing response_answers for this response
            $stmtExistingAns = $pdo->prepare("SELECT id, question_id FROM response_answers WHERE response_id = ?");
            $stmtExistingAns->execute([$id]);
            $existingAnsMap = [];
            foreach ($stmtExistingAns->fetchAll() as $ea) {
                $existingAnsMap[(int)$ea['question_id']] = (int)$ea['id'];
            }

            $stmtInsertAns = $pdo->prepare("INSERT INTO response_answers (response_id, question_id, rating_value, text_value) VALUES (?, ?, ?, ?)");
            $stmtUpdateAns = $pdo->prepare("UPDATE response_answers SET rating_value = ?, text_value = ? WHERE id = ?");
            $stmtDeleteAns = $pdo->prepare("DELETE FROM response_answers WHERE id = ?");

            foreach ($answers as $ans) {
                $qId = isset($ans['question_id']) ? (int)$ans['question_id'] : 0;
                if (!$qId || !isset($validQuestions[$qId])) {
                    continue;
                }

                $qType = $validQuestions[$qId];
                $ratingVal = null;
                $textVal = null;

                if ($qType === 'rating') {
                    if (isset($ans['rating_value']) && $ans['rating_value'] !== '' && $ans['rating_value'] !== null) {
                        $rv = (int)$ans['rating_value'];
                        if ($rv >= 1 && $rv <= 5) {
                            $ratingVal = $rv;
                        }
                    }
                } else {
                    if (isset($ans['text_value']) && $ans['text_value'] !== null) {
                        $tv = trim((string)$ans['text_value']);
                        if ($tv !== '') {
                            $textVal = $tv;
                        }
                    }
                }

                $isEmpty = ($ratingVal === null && $textVal === null);
                if ($isEmpty) {
                    if (isset($existingAnsMap[$qId])) {
                        $stmtDeleteAns->execute([$existingAnsMap[$qId]]);
                    }
                } else {
                    if (isset($existingAnsMap[$qId])) {
                        $stmtUpdateAns->execute([$ratingVal, $textVal, $existingAnsMap[$qId]]);
                    } else {
                        $stmtInsertAns->execute([$id, $qId, $ratingVal, $textVal]);
                    }
                }
            }
        }

        $pdo->commit();

        $stmtUpdated = $pdo->prepare("SELECT r.*, s.title as survey_title,
            (SELECT AVG(rating_value) FROM response_answers WHERE response_id = r.id AND rating_value IS NOT NULL) as avg_rating
            FROM responses r
            JOIN surveys s ON r.survey_id = s.id
            WHERE r.id = ?");
        $stmtUpdated->execute([$id]);
        $updated = $stmtUpdated->fetch();
        if ($updated) {
            $updated['avg_rating'] = $updated['avg_rating'] !== null ? round((float)$updated['avg_rating'], 2) : null;
        }

        jsonResponse($updated, 200, "บันทึกการแก้ไขคำตอบเรียบร้อยแล้ว");
    } catch (Exception $e) {
        $pdo->rollBack();
        jsonResponse(null, 500, "เกิดข้อผิดพลาดในการแก้ไขคำตอบ: " . $e->getMessage());
    }
} elseif ($method === 'DELETE') {
    requireAuth();
    $id = isset($_GET['id']) ? (int)$_GET['id'] : (isset(getJsonInput()['id']) ? (int)getJsonInput()['id'] : null);
    
    if (!$id) {
        jsonResponse(null, 400, "กรุณาระบุรหัสคำตอบที่ต้องการลบ");
    }
    
    try {
        $stmt = $pdo->prepare("DELETE FROM responses WHERE id = ?");
        $stmt->execute([$id]);
        jsonResponse(['id' => $id], 200, "ลบข้อมูลคำตอบเรียบร้อยแล้ว");
    } catch (Exception $e) {
        jsonResponse(null, 500, "เกิดข้อผิดพลาดในการลบคำตอบ: " . $e->getMessage());
    }
} else {
    jsonResponse(null, 405, "Method not allowed");
}
