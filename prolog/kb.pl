% ============================================================
%  kb.pl  -  Knowledge Base for the Cardiovascular Expert System
%  Educational use only. Not a substitute for a physician.
% ============================================================
:- module(kb, [disease/2, rule/4, red_flag/3, question/2, treatment/2,
               risk_factor/2, symptom_of_interest/1]).

% disease(Id, DisplayName)
disease(mi,          'Myocardial Infarction (MI)').
disease(angina,      'Angina Pectoris').
disease(hf,          'Heart Failure').
disease(htn,         'Hypertension').
disease(af,          'Atrial Fibrillation').
disease(pericarditis,'Acute Pericarditis').
disease(as,          'Aortic Stenosis').
disease(pe,          'Pulmonary Embolism').
disease(dvt,         'Deep Vein Thrombosis').

% rule(RuleId, Disease, [Evidence...], RuleCF)
rule(mi_1, mi, [chest_pain_pressure, pain_radiates, sweating],        0.70).
rule(mi_2, mi, [chest_pain_pressure, dyspnea, nausea],                0.50).
rule(mi_3, mi, [chest_pain_pressure, troponin_high],                  0.90).
rule(mi_4, mi, [st_elevation],                                        0.85).
rule(mi_5, mi, [chest_pain_pressure, pain_over_20min, no_relief_rest],0.60).
rule(mi_6, mi, [chest_pain_pressure, sweating, dyspnea],              0.65).

rule(ang_1, angina, [chest_pain_exertion, relief_rest],               0.80).
rule(ang_2, angina, [chest_pain_pressure, chest_pain_exertion],       0.55).
rule(ang_3, angina, [chest_pain_at_rest, pain_crescendo],             0.70).

rule(hf_1, hf, [dyspnea_exertion, leg_swelling, fatigue],             0.70).
rule(hf_2, hf, [orthopnea, leg_swelling],                             0.75).
rule(hf_3, hf, [orthopnea, pnd],                                      0.70).
rule(hf_4, hf, [dyspnea_exertion, rapid_weight_gain],                 0.50).

rule(htn_1, htn, [bp_high],                                           0.80).
rule(htn_2, htn, [headache, dizziness, family_htn],                   0.40).
rule(htn_3, htn, [bp_high, family_htn],                               0.85).

rule(af_1, af, [palpitations, irregular_pulse],                       0.80).
rule(af_2, af, [palpitations, dizziness, fatigue],                    0.40).
rule(af_3, af, [ecg_irregular],                                       0.90).

rule(per_1, pericarditis, [sharp_chest_pain, pain_worse_lying, relief_leaning_forward], 0.85).
rule(per_2, pericarditis, [sharp_chest_pain, recent_viral, fever],    0.60).
rule(per_3, pericarditis, [friction_rub],                             0.80).

rule(as_1, as, [syncope_exertion, chest_pain_exertion, dyspnea_exertion], 0.80).
rule(as_2, as, [systolic_murmur, dyspnea_exertion],                   0.70).
rule(as_3, as, [systolic_murmur, syncope_exertion],                   0.75).

rule(pe_1, pe, [sudden_dyspnea, pleuritic_pain],                      0.60).
rule(pe_2, pe, [sudden_dyspnea, recent_immobilization, unilateral_leg_swelling], 0.80).
rule(pe_3, pe, [sudden_dyspnea, hemoptysis],                          0.70).

rule(dvt_1, dvt, [unilateral_leg_swelling, calf_pain, leg_warmth],    0.80).
rule(dvt_2, dvt, [unilateral_leg_swelling, recent_immobilization],    0.60).

% red_flag(Id, [RequiredEvidence], Message)
red_flag(acs, [chest_pain_pressure, sweating, dyspnea],
         'Possible acute coronary syndrome - call emergency services now.').
red_flag(st,  [st_elevation],
         'ST elevation on ECG - suspected STEMI, immediate hospital care.').
red_flag(pe,  [sudden_dyspnea, hemoptysis],
         'Sudden shortness of breath with coughing blood - possible pulmonary embolism.').
red_flag(syn, [syncope_exertion, chest_pain_exertion],
         'Fainting and chest pain on exertion - urgent cardiac evaluation needed.').

% question(Symptom, PlainEnglishQuestion)
question(chest_pain_pressure,'Do you feel pressure, tightness or heaviness in your chest?').
question(pain_radiates,      'Does the pain spread to your left arm, jaw or back?').
question(sweating,           'Are you sweating heavily (cold sweat)?').
question(dyspnea,            'Are you short of breath right now?').
question(nausea,             'Do you feel nauseous or have you vomited?').
question(pain_over_20min,    'Has the pain lasted more than 20 minutes?').
question(no_relief_rest,     'Does the pain stay even when you rest?').
question(chest_pain_exertion,'Does chest pain come when you walk fast or climb stairs?').
question(relief_rest,        'Does the pain go away within a few minutes of resting?').
question(chest_pain_at_rest, 'Do you get chest pain while resting?').
question(pain_crescendo,     'Is the pain getting more frequent or stronger lately?').
question(dyspnea_exertion,   'Do you get short of breath with light activity?').
question(leg_swelling,       'Are both of your ankles or legs swollen?').
question(fatigue,            'Do you feel unusually tired most days?').
question(orthopnea,          'Do you need extra pillows to breathe comfortably at night?').
question(pnd,                'Do you wake up at night gasping for breath?').
question(rapid_weight_gain,  'Did you gain more than 2 kg in a few days?').
question(headache,           'Do you have frequent headaches?').
question(dizziness,          'Do you feel dizzy or light-headed?').
question(palpitations,       'Do you feel your heart racing or fluttering?').
question(irregular_pulse,    'Is your pulse irregular when you check it?').
question(sharp_chest_pain,   'Is the chest pain sharp (like a stabbing)?').
question(pain_worse_lying,   'Is the pain worse when lying flat or breathing in?').
question(relief_leaning_forward,'Does leaning forward ease the pain?').
question(recent_viral,       'Did you have a cold or flu in the last 2 weeks?').
question(fever,              'Do you have a fever?').
question(syncope_exertion,   'Have you fainted during physical effort?').
question(sudden_dyspnea,     'Did the shortness of breath start suddenly?').
question(pleuritic_pain,     'Does chest pain get sharper when you take a deep breath?').
question(hemoptysis,         'Are you coughing up blood?').
question(recent_immobilization,'Recent surgery, long trip or bed rest in the last 4 weeks?').
question(unilateral_leg_swelling,'Is only ONE leg swollen?').
question(calf_pain,          'Do you have pain or tenderness in the calf?').
question(leg_warmth,         'Is the swollen leg warm or red?').
question(family_htn,         'Does hypertension run in your family?').
% clinical findings (entered in the Vitals & Tests step)
question(bp_high,            'Is the measured blood pressure 140/90 mmHg or higher?').
question(troponin_high,      'Is the troponin test result above normal?').
question(st_elevation,       'Does the ECG show ST-segment elevation?').
question(ecg_irregular,      'Does the ECG show an irregularly irregular rhythm without P waves?').
question(friction_rub,       'Did the doctor hear a pericardial friction rub?').
question(systolic_murmur,    'Did the doctor hear an ejection systolic murmur?').

% treatment(Disease, Advice)
treatment(mi,  'Emergency care: aspirin if not allergic, urgent ECG/troponin, PCI evaluation.').
treatment(angina,'Cardiology visit, stress test, nitrates for relief, control risk factors.').
treatment(hf,  'Echocardiography, BNP test, diuretics/ACE-inhibitors per physician, limit salt.').
treatment(htn, 'Repeat BP readings, lifestyle changes (salt, weight, exercise), physician review.').
treatment(af,  '12-lead ECG, assess stroke risk (CHA2DS2-VASc), rate/rhythm control per physician.').
treatment(pericarditis,'Echocardiography, anti-inflammatory treatment under physician supervision.').
treatment(as,  'Echocardiography, avoid heavy exertion, valve replacement evaluation.').
treatment(pe,  'Emergency: CT pulmonary angiography, D-dimer, anticoagulation.').
treatment(dvt, 'Doppler ultrasound of the leg, D-dimer, anticoagulation under physician care.').

% risk_factor(Id, Points)  - simplified, Framingham-inspired
risk_factor(age_55_plus, 2).
risk_factor(male,        1).
risk_factor(smoker,      2).
risk_factor(diabetes,    2).
risk_factor(hypertension,2).
risk_factor(high_chol,   1).
risk_factor(family_cvd,  1).
risk_factor(obese,       1).

symptom_of_interest(S) :- question(S, _).
