<?php
// /Applications/MAMP/htdocs/Feedback/api/surveys.php
require_once 'config.php';

const VALID_RATING_TEMPLATES = [
    'emoji-classic',
    'star-gold',
    'vector-mood',
    'heart-pulse',
    'pill-segmented',
    'likert-cards',
    'ribbon-medal',
    'thumb-meter',
    'battery-energy',
    'thermometer-heat',
    'academic-bubble',
    'flame-streak',
    'gem-diamond',
    'weather-sky',
    'plant-growth',
    'grade-stamp',
    'dot-step-slider',
    'swiss-minimal',
    'soft-3d-keys',
    'speed-gauge',
    'cat-mascot'
];

const VALID_SURVEY_STATUSES = ['draft', 'published', 'closed'];

function normalizeRatingTemplate($value): string {
    $key = trim((string)($value ?? ''));
    return in_array($key, VALID_RATING_TEMPLATES, true) ? $key : 'emoji-classic';
}

function normalizeSurveyStatus($value, string $fallback = 'draft'): string {
    $status = trim((string)($value ?? ''));
    return in_array($status, VALID_SURVEY_STATUSES, true) ? $status : $fallback;
}

function ensureSurveyRatingTemplateColumn(PDO $pdo): bool {
    try {
        $stmt = $pdo->query("SHOW COLUMNS FROM surveys LIKE 'rating_template'");
        if ($stmt && $stmt->fetch()) {
            return true;
        }
        $pdo->exec("ALTER TABLE surveys ADD COLUMN rating_template VARCHAR(50) NOT NULL DEFAULT 'emoji-classic' AFTER status");
        return true;
    } catch (Exception $e) {
        return false;
    }
}

$hasRatingTemplateCol = ensureSurveyRatingTemplateColumn($pdo);

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $public = isset($_GET['public']) && $_GET['public'] == '1';
    $preview = isset($_GET['preview']) && $_GET['preview'] == '1';
    $isAdmin = isset($_SESSION['admin_id']);

    if (isset($_GET['id'])) {
        $id = (int)$_GET['id'];
        
        // If not public and not admin, require auth
        if (!$public && !$isAdmin) {
            requireAuth();
        }
        
        $stmt = $pdo->prepare("SELECT * FROM surveys WHERE id = ?");
        $stmt->execute([$id]);
        $survey = $stmt->fetch();
        
        if (!$survey) {
            jsonResponse(null, 404, "ไม่พบแบบประเมินที่ระบุ");
        }
        
        // Allow viewing draft/closed only in explicit admin preview mode
        if ($public && !($preview && $isAdmin) && $survey['status'] !== 'published') {
            $closedMessage = $survey['status'] === 'closed'
                ? "แบบประเมินนี้ปิดรับการประเมินแล้ว"
                : "แบบประเมินนี้ยังไม่เปิดให้ทำแบบประเมิน";
            jsonResponse([
                'id' => (int)$survey['id'],
                'title' => $survey['title'],
                'category' => $survey['category'] ?? 'ทั่วไป',
                'status' => $survey['status']
            ], 403, $closedMessage);
        }

        $survey['rating_template'] = normalizeRatingTemplate($survey['rating_template'] ?? 'emoji-classic');
        
        $stmt = $pdo->prepare("SELECT * FROM survey_sections WHERE survey_id = ? ORDER BY sort_order ASC, id ASC");
        $stmt->execute([$id]);
        $sections = $stmt->fetchAll();
        
        foreach ($sections as &$section) {
            $stmtQ = $pdo->prepare("SELECT * FROM survey_questions WHERE section_id = ? ORDER BY sort_order ASC, id ASC");
            $stmtQ->execute([$section['id']]);
            $section['questions'] = $stmtQ->fetchAll();
            foreach ($section['questions'] as &$q) {
                if (!empty($q['options_json'])) {
                    $decoded = json_decode($q['options_json'], true);
                    $q['options'] = is_array($decoded) ? $decoded : [];
                } else {
                    $q['options'] = [];
                }
            }
        }
        $survey['sections'] = $sections;
        
        // Include response stats for this survey
        $stmtStats = $pdo->prepare("SELECT COUNT(*) as response_count, 
            (SELECT AVG(ra.rating_value) FROM response_answers ra JOIN responses r ON ra.response_id = r.id WHERE r.survey_id = ?) as avg_rating 
            FROM responses WHERE survey_id = ?");
        $stmtStats->execute([$id, $id]);
        $stats = $stmtStats->fetch();
        $survey['response_count'] = (int)($stats['response_count'] ?? 0);
        $survey['avg_rating'] = $stats['avg_rating'] !== null ? round((float)$stats['avg_rating'], 2) : null;

        jsonResponse($survey);
    } elseif ($public) {
        // Public listing: return only published surveys
        $ratingColSql = $hasRatingTemplateCol ? ", s.rating_template" : "";
        $stmt = $pdo->query("SELECT s.id, s.title, s.category, s.description, s.status{$ratingColSql}, s.created_at,
            (SELECT COUNT(*) FROM responses WHERE survey_id = s.id) as response_count
            FROM surveys s WHERE s.status = 'published' ORDER BY s.created_at DESC");
        $publicSurveys = $stmt->fetchAll();
        foreach ($publicSurveys as &$ps) {
            $ps['rating_template'] = normalizeRatingTemplate($ps['rating_template'] ?? 'emoji-classic');
        }
        jsonResponse($publicSurveys);
    } else {
        // Admin listing: return all surveys with stats
        requireAuth();
        $stmt = $pdo->query("SELECT s.*, 
            (SELECT COUNT(*) FROM responses WHERE survey_id = s.id) as response_count,
            (SELECT AVG(ra.rating_value) FROM response_answers ra JOIN responses r ON ra.response_id = r.id WHERE r.survey_id = s.id AND ra.rating_value IS NOT NULL) as avg_rating
            FROM surveys s ORDER BY s.id DESC");
        $surveys = $stmt->fetchAll();
        foreach ($surveys as &$s) {
            $s['response_count'] = (int)($s['response_count'] ?? 0);
            $s['avg_rating'] = $s['avg_rating'] !== null ? round((float)$s['avg_rating'], 2) : null;
            $s['rating_template'] = normalizeRatingTemplate($s['rating_template'] ?? 'emoji-classic');
        }
        jsonResponse($surveys);
    }
} elseif ($method === 'POST') {
    requireAuth();
    $input = getJsonInput();
    
    $title = trim($input['title'] ?? '');
    if (empty($title)) {
        jsonResponse(null, 400, "กรุณาระบุชื่อแบบประเมิน");
    }
    
    try {
        $pdo->beginTransaction();

        $surveyStatus = normalizeSurveyStatus($input['status'] ?? 'draft', 'draft');
        $ratingTemplate = normalizeRatingTemplate($input['rating_template'] ?? 'emoji-classic');

        if ($hasRatingTemplateCol) {
            $stmt = $pdo->prepare("INSERT INTO surveys (title, category, description, status, rating_template, created_by) VALUES (?, ?, ?, ?, ?, ?)");
            $stmt->execute([
                $title,
                trim($input['category'] ?? 'ทั่วไป'),
                trim($input['description'] ?? ''),
                $surveyStatus,
                $ratingTemplate,
                $_SESSION['admin_id'] ?? 1
            ]);
        } else {
            $stmt = $pdo->prepare("INSERT INTO surveys (title, category, description, status, created_by) VALUES (?, ?, ?, ?, ?)");
            $stmt->execute([
                $title,
                trim($input['category'] ?? 'ทั่วไป'),
                trim($input['description'] ?? ''),
                $surveyStatus,
                $_SESSION['admin_id'] ?? 1
            ]);
        }
        $surveyId = $pdo->lastInsertId();
        
        if (!empty($input['sections']) && is_array($input['sections'])) {
            foreach ($input['sections'] as $sIndex => $section) {
                $secTitle = trim($section['title'] ?? ('ส่วนที่ ' . ($sIndex + 1)));
                $secType = $section['section_type'] ?? 'rating';
                
                $stmtSec = $pdo->prepare("INSERT INTO survey_sections (survey_id, title, section_type, sort_order) VALUES (?, ?, ?, ?)");
                $stmtSec->execute([$surveyId, $secTitle, $secType, $sIndex + 1]);
                $sectionId = $pdo->lastInsertId();
                
                if (!empty($section['questions']) && is_array($section['questions'])) {
                    foreach ($section['questions'] as $qIndex => $question) {
                        $qText = trim($question['question_text'] ?? '');
                        if (empty($qText)) continue;
                        
                        $qDescription = trim($question['question_description'] ?? $question['description'] ?? '');
                        $qType = $question['question_type'] ?? 'rating';
                        $optionsJson = null;
                        if (!empty($question['options']) && is_array($question['options'])) {
                            $cleanOpts = array_values(array_filter(array_map('trim', $question['options'])));
                            if (!empty($cleanOpts)) {
                                $optionsJson = json_encode($cleanOpts, JSON_UNESCAPED_UNICODE);
                            }
                        }
                        
                        $stmtQ = $pdo->prepare("INSERT INTO survey_questions (section_id, question_text, question_description, question_type, options_json, is_required, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)");
                        $stmtQ->execute([
                            $sectionId, 
                            $qText, 
                            $qDescription,
                            $qType,
                            $optionsJson,
                            isset($question['is_required']) ? ($question['is_required'] ? 1 : 0) : 1,
                            $qIndex + 1
                        ]);
                    }
                }
            }
        }
        
        $pdo->commit();
        jsonResponse(['id' => (int)$surveyId], 201, "สร้างแบบประเมินสำเร็จ");
    } catch (Exception $e) {
        $pdo->rollBack();
        jsonResponse(null, 500, "เกิดข้อผิดพลาดในการสร้างแบบประเมิน: " . $e->getMessage());
    }
} elseif ($method === 'PUT') {
    requireAuth();
    $input = getJsonInput();
    $id = isset($input['id']) ? (int)$input['id'] : null;
    
    if (!$id) {
        jsonResponse(null, 400, "ไม่พบรหัสแบบประเมิน (Missing survey ID)");
    }
    
    $title = trim($input['title'] ?? '');
    if (empty($title)) {
        jsonResponse(null, 400, "กรุณาระบุชื่อแบบประเมิน");
    }
    
    try {
        $pdo->beginTransaction();
        
        // Update main survey record
        $surveyStatus = normalizeSurveyStatus($input['status'] ?? 'draft', 'draft');
        $ratingTemplate = normalizeRatingTemplate($input['rating_template'] ?? 'emoji-classic');

        if ($hasRatingTemplateCol) {
            $stmt = $pdo->prepare("UPDATE surveys SET title = ?, category = ?, description = ?, status = ?, rating_template = ?, updated_at = NOW() WHERE id = ?");
            $stmt->execute([
                $title,
                trim($input['category'] ?? 'ทั่วไป'),
                trim($input['description'] ?? ''),
                $surveyStatus,
                $ratingTemplate,
                $id
            ]);
        } else {
            $stmt = $pdo->prepare("UPDATE surveys SET title = ?, category = ?, description = ?, status = ?, updated_at = NOW() WHERE id = ?");
            $stmt->execute([
                $title,
                trim($input['category'] ?? 'ทั่วไป'),
                trim($input['description'] ?? ''),
                $surveyStatus,
                $id
            ]);
        }
        
        // If sections are supplied, update existing sections & questions in place
        // so that existing response_answers referencing survey_questions.id are preserved
        if (isset($input['sections']) && is_array($input['sections'])) {
            $preserveIdsMode = !empty($input['preserve_ids']);

            $stmtExistingSec = $pdo->prepare("SELECT id, title, section_type, sort_order FROM survey_sections WHERE survey_id = ? ORDER BY sort_order ASC, id ASC");
            $stmtExistingSec->execute([$id]);
            $existingSections = $stmtExistingSec->fetchAll();
            $existingSectionMap = [];
            foreach ($existingSections as $es) {
                $existingSectionMap[(int)$es['id']] = $es;
            }

            $stmtExistingQ = $pdo->prepare("SELECT q.id, q.section_id, q.question_text, q.question_type, q.sort_order
                FROM survey_questions q
                JOIN survey_sections s ON q.section_id = s.id
                WHERE s.survey_id = ?
                ORDER BY s.sort_order ASC, q.sort_order ASC, q.id ASC");
            $stmtExistingQ->execute([$id]);
            $existingQuestions = $stmtExistingQ->fetchAll();
            $existingQuestionMap = [];
            foreach ($existingQuestions as $eq) {
                $existingQuestionMap[(int)$eq['id']] = $eq;
            }

            $hasExplicitIds = $preserveIdsMode;
            if (!$hasExplicitIds) {
                foreach ($input['sections'] as $sec) {
                    if (!empty($sec['id'])) {
                        $hasExplicitIds = true;
                        break;
                    }
                    if (!empty($sec['questions']) && is_array($sec['questions'])) {
                        foreach ($sec['questions'] as $q) {
                            if (!empty($q['id'])) {
                                $hasExplicitIds = true;
                                break 2;
                            }
                        }
                    }
                }
            }

            $stmtUpdateSec = $pdo->prepare("UPDATE survey_sections SET title = ?, section_type = ?, sort_order = ? WHERE id = ? AND survey_id = ?");
            $stmtInsertSec = $pdo->prepare("INSERT INTO survey_sections (survey_id, title, section_type, sort_order) VALUES (?, ?, ?, ?)");
            $stmtUpdateQ = $pdo->prepare("UPDATE survey_questions SET section_id = ?, question_text = ?, question_description = ?, question_type = ?, options_json = ?, is_required = ?, sort_order = ? WHERE id = ?");
            $stmtInsertQ = $pdo->prepare("INSERT INTO survey_questions (section_id, question_text, question_description, question_type, options_json, is_required, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)");

            $keptSectionIds = [];
            $keptQuestionIds = [];

            foreach ($input['sections'] as $sIndex => $section) {
                $secTitle = trim($section['title'] ?? ('ส่วนที่ ' . ($sIndex + 1)));
                $secType = $section['section_type'] ?? 'rating';
                $secSortOrder = $sIndex + 1;

                $matchedSectionId = null;
                $reqSecId = isset($section['id']) && is_numeric($section['id']) ? (int)$section['id'] : 0;

                if ($reqSecId > 0 && isset($existingSectionMap[$reqSecId]) && !isset($keptSectionIds[$reqSecId])) {
                    $matchedSectionId = $reqSecId;
                } elseif (!$hasExplicitIds) {
                    foreach ($existingSections as $es) {
                        $eid = (int)$es['id'];
                        if (!isset($keptSectionIds[$eid]) && trim($es['title']) === $secTitle) {
                            $matchedSectionId = $eid;
                            break;
                        }
                    }
                    if ($matchedSectionId === null && isset($existingSections[$sIndex])) {
                        $eid = (int)$existingSections[$sIndex]['id'];
                        if (!isset($keptSectionIds[$eid])) {
                            $matchedSectionId = $eid;
                        }
                    }
                }

                if ($matchedSectionId !== null) {
                    $stmtUpdateSec->execute([$secTitle, $secType, $secSortOrder, $matchedSectionId, $id]);
                    $sectionId = $matchedSectionId;
                } else {
                    $stmtInsertSec->execute([$id, $secTitle, $secType, $secSortOrder]);
                    $sectionId = (int)$pdo->lastInsertId();
                }
                $keptSectionIds[$sectionId] = true;

                if (!empty($section['questions']) && is_array($section['questions'])) {
                    foreach ($section['questions'] as $qIndex => $question) {
                        $qText = trim($question['question_text'] ?? '');
                        if (empty($qText)) continue;

                        $qDescription = trim($question['question_description'] ?? $question['description'] ?? '');
                        $qType = $question['question_type'] ?? 'rating';
                        $optionsJson = null;
                        if (!empty($question['options']) && is_array($question['options'])) {
                            $cleanOpts = array_values(array_filter(array_map('trim', $question['options']), function($v) {
                                return $v !== '';
                            }));
                            if (!empty($cleanOpts)) {
                                $optionsJson = json_encode($cleanOpts, JSON_UNESCAPED_UNICODE);
                            }
                        }
                        $isRequired = isset($question['is_required']) ? ($question['is_required'] ? 1 : 0) : 1;
                        $qSortOrder = $qIndex + 1;

                        $matchedQuestionId = null;
                        $reqQId = isset($question['id']) && is_numeric($question['id']) ? (int)$question['id'] : 0;

                        if ($reqQId > 0 && isset($existingQuestionMap[$reqQId]) && !isset($keptQuestionIds[$reqQId])) {
                            $matchedQuestionId = $reqQId;
                        } elseif (!$hasExplicitIds) {
                            foreach ($existingQuestions as $eq) {
                                $eqId = (int)$eq['id'];
                                if (!isset($keptQuestionIds[$eqId]) && (int)$eq['section_id'] === $sectionId && trim($eq['question_text']) === $qText) {
                                    $matchedQuestionId = $eqId;
                                    break;
                                }
                            }
                            if ($matchedQuestionId === null) {
                                foreach ($existingQuestions as $eq) {
                                    $eqId = (int)$eq['id'];
                                    if (!isset($keptQuestionIds[$eqId]) && trim($eq['question_text']) === $qText) {
                                        $matchedQuestionId = $eqId;
                                        break;
                                    }
                                }
                            }
                        }

                        if ($matchedQuestionId !== null) {
                            $stmtUpdateQ->execute([
                                $sectionId,
                                $qText,
                                $qDescription,
                                $qType,
                                $optionsJson,
                                $isRequired,
                                $qSortOrder,
                                $matchedQuestionId
                            ]);
                            $questionId = $matchedQuestionId;
                        } else {
                            $stmtInsertQ->execute([
                                $sectionId,
                                $qText,
                                $qDescription,
                                $qType,
                                $optionsJson,
                                $isRequired,
                                $qSortOrder
                            ]);
                            $questionId = (int)$pdo->lastInsertId();
                        }
                        $keptQuestionIds[$questionId] = true;
                    }
                }
            }

            // Delete ONLY questions that were removed
            $questionIdsToDelete = [];
            foreach ($existingQuestionMap as $eqId => $_) {
                if (!isset($keptQuestionIds[$eqId])) {
                    $questionIdsToDelete[] = $eqId;
                }
            }
            if (!empty($questionIdsToDelete)) {
                $placeholders = implode(',', array_fill(0, count($questionIdsToDelete), '?'));
                $stmtDelQ = $pdo->prepare("DELETE FROM survey_questions WHERE id IN ($placeholders)");
                $stmtDelQ->execute($questionIdsToDelete);
            }

            // Delete ONLY sections that were removed
            $sectionIdsToDelete = [];
            foreach ($existingSectionMap as $esId => $_) {
                if (!isset($keptSectionIds[$esId])) {
                    $sectionIdsToDelete[] = $esId;
                }
            }
            if (!empty($sectionIdsToDelete)) {
                $placeholders = implode(',', array_fill(0, count($sectionIdsToDelete), '?'));
                $stmtDelS = $pdo->prepare("DELETE FROM survey_sections WHERE survey_id = ? AND id IN ($placeholders)");
                $stmtDelS->execute(array_merge([$id], $sectionIdsToDelete));
            }
        }
        
        $pdo->commit();
        jsonResponse(['id' => $id], 200, "บันทึกการแก้ไขแบบประเมินสำเร็จ");
    } catch (Exception $e) {
        $pdo->rollBack();
        jsonResponse(null, 500, "เกิดข้อผิดพลาดในการแก้ไขแบบประเมิน: " . $e->getMessage());
    }
} elseif ($method === 'PATCH') {
    requireAuth();
    $input = getJsonInput();
    $id = isset($input['id']) ? (int)$input['id'] : null;
    $hasStatus = array_key_exists('status', $input) && $input['status'] !== null && $input['status'] !== '';
    $hasTemplate = $hasRatingTemplateCol && array_key_exists('rating_template', $input) && $input['rating_template'] !== null && $input['rating_template'] !== '';

    if (!$id || (!$hasStatus && !$hasTemplate)) {
        jsonResponse(null, 400, "ข้อมูลไม่ครบถ้วน");
    }

    $fields = [];
    $params = [];
    $responseData = ['id' => $id];

    if ($hasStatus) {
        $status = trim((string)$input['status']);
        if (!in_array($status, VALID_SURVEY_STATUSES, true)) {
            jsonResponse(null, 400, "สถานะแบบประเมินไม่ถูกต้อง");
        }
        $fields[] = "status = ?";
        $params[] = $status;
        $responseData['status'] = $status;
    }

    if ($hasTemplate) {
        $ratingTemplate = normalizeRatingTemplate($input['rating_template']);
        $fields[] = "rating_template = ?";
        $params[] = $ratingTemplate;
        $responseData['rating_template'] = $ratingTemplate;
    }

    $fields[] = "updated_at = NOW()";
    $params[] = $id;

    $stmt = $pdo->prepare("UPDATE surveys SET " . implode(', ', $fields) . " WHERE id = ?");
    $stmt->execute($params);
    jsonResponse($responseData, 200, "อัปเดตสถานะสำเร็จ");
} elseif ($method === 'DELETE') {
    requireAuth();
    $input = getJsonInput();
    $id = isset($_GET['id']) ? (int)$_GET['id'] : (isset($input['id']) ? (int)$input['id'] : null);
    
    if (!$id) {
        jsonResponse(null, 400, "กรุณาระบุรหัสแบบประเมินที่ต้องการลบ");
    }
    
    try {
        $stmt = $pdo->prepare("DELETE FROM surveys WHERE id = ?");
        $stmt->execute([$id]);
        jsonResponse(['id' => $id], 200, "ลบแบบประเมินเรียบร้อยแล้ว");
    } catch (Exception $e) {
        jsonResponse(null, 500, "ไม่สามารถลบแบบประเมินได้: " . $e->getMessage());
    }
} else {
    jsonResponse(null, 405, "Method not allowed");
}
