/* Generated from prolog/kb.pl by prolog/export_kb.pl - do not edit by hand. */
window.KB =  {
  "diseases": [
    {"id":"mi", "name":"Myocardial Infarction (MI)"},
    {"id":"angina", "name":"Angina Pectoris"},
    {"id":"hf", "name":"Heart Failure"},
    {"id":"htn", "name":"Hypertension"},
    {"id":"af", "name":"Atrial Fibrillation"},
    {"id":"pericarditis", "name":"Acute Pericarditis"},
    {"id":"as", "name":"Aortic Stenosis"},
    {"id":"pe", "name":"Pulmonary Embolism"},
    {"id":"dvt", "name":"Deep Vein Thrombosis"}
  ],
  "questions": [
    {"id":"chest_pain_pressure", "text":"Do you feel pressure, tightness or heaviness in your chest?"},
    {"id":"pain_radiates", "text":"Does the pain spread to your left arm, jaw or back?"},
    {"id":"sweating", "text":"Are you sweating heavily (cold sweat)?"},
    {"id":"dyspnea", "text":"Are you short of breath right now?"},
    {"id":"nausea", "text":"Do you feel nauseous or have you vomited?"},
    {"id":"pain_over_20min", "text":"Has the pain lasted more than 20 minutes?"},
    {"id":"no_relief_rest", "text":"Does the pain stay even when you rest?"},
    {"id":"chest_pain_exertion", "text":"Does chest pain come when you walk fast or climb stairs?"},
    {"id":"relief_rest", "text":"Does the pain go away within a few minutes of resting?"},
    {"id":"chest_pain_at_rest", "text":"Do you get chest pain while resting?"},
    {"id":"pain_crescendo", "text":"Is the pain getting more frequent or stronger lately?"},
    {"id":"dyspnea_exertion", "text":"Do you get short of breath with light activity?"},
    {"id":"leg_swelling", "text":"Are both of your ankles or legs swollen?"},
    {"id":"fatigue", "text":"Do you feel unusually tired most days?"},
    {"id":"orthopnea", "text":"Do you need extra pillows to breathe comfortably at night?"},
    {"id":"pnd", "text":"Do you wake up at night gasping for breath?"},
    {"id":"rapid_weight_gain", "text":"Did you gain more than 2 kg in a few days?"},
    {"id":"headache", "text":"Do you have frequent headaches?"},
    {"id":"dizziness", "text":"Do you feel dizzy or light-headed?"},
    {"id":"palpitations", "text":"Do you feel your heart racing or fluttering?"},
    {"id":"irregular_pulse", "text":"Is your pulse irregular when you check it?"},
    {"id":"sharp_chest_pain", "text":"Is the chest pain sharp (like a stabbing)?"},
    {"id":"pain_worse_lying", "text":"Is the pain worse when lying flat or breathing in?"},
    {"id":"relief_leaning_forward", "text":"Does leaning forward ease the pain?"},
    {"id":"recent_viral", "text":"Did you have a cold or flu in the last 2 weeks?"},
    {"id":"fever", "text":"Do you have a fever?"},
    {"id":"syncope_exertion", "text":"Have you fainted during physical effort?"},
    {"id":"sudden_dyspnea", "text":"Did the shortness of breath start suddenly?"},
    {"id":"pleuritic_pain", "text":"Does chest pain get sharper when you take a deep breath?"},
    {"id":"hemoptysis", "text":"Are you coughing up blood?"},
    {"id":"recent_immobilization", "text":"Recent surgery, long trip or bed rest in the last 4 weeks?"},
    {"id":"unilateral_leg_swelling", "text":"Is only ONE leg swollen?"},
    {"id":"calf_pain", "text":"Do you have pain or tenderness in the calf?"},
    {"id":"leg_warmth", "text":"Is the swollen leg warm or red?"},
    {"id":"family_htn", "text":"Does hypertension run in your family?"},
    {"id":"bp_high", "text":"Is the measured blood pressure 140/90 mmHg or higher?"},
    {"id":"troponin_high", "text":"Is the troponin test result above normal?"},
    {"id":"st_elevation", "text":"Does the ECG show ST-segment elevation?"},
    {"id":"ecg_irregular", "text":"Does the ECG show an irregularly irregular rhythm without P waves?"},
    {"id":"friction_rub", "text":"Did the doctor hear a pericardial friction rub?"},
    {"id":"systolic_murmur", "text":"Did the doctor hear an ejection systolic murmur?"}
  ],
  "redFlags": [
    {
      "id":"acs",
      "message":"Possible acute coronary syndrome - call emergency services now.",
      "requires": ["chest_pain_pressure", "sweating", "dyspnea" ]
    },
    {
      "id":"st",
      "message":"ST elevation on ECG - suspected STEMI, immediate hospital care.",
      "requires": ["st_elevation" ]
    },
    {
      "id":"pe",
      "message":"Sudden shortness of breath with coughing blood - possible pulmonary embolism.",
      "requires": ["sudden_dyspnea", "hemoptysis" ]
    },
    {
      "id":"syn",
      "message":"Fainting and chest pain on exertion - urgent cardiac evaluation needed.",
      "requires": ["syncope_exertion", "chest_pain_exertion" ]
    }
  ],
  "riskFactors": [
    {"id":"age_55_plus", "points":2},
    {"id":"male", "points":1},
    {"id":"smoker", "points":2},
    {"id":"diabetes", "points":2},
    {"id":"hypertension", "points":2},
    {"id":"high_chol", "points":1},
    {"id":"family_cvd", "points":1},
    {"id":"obese", "points":1}
  ],
  "rules": [
    {"cf":0.7, "conds": ["chest_pain_pressure", "pain_radiates", "sweating" ], "disease":"mi", "id":"mi_1"},
    {"cf":0.5, "conds": ["chest_pain_pressure", "dyspnea", "nausea" ], "disease":"mi", "id":"mi_2"},
    {"cf":0.9, "conds": ["chest_pain_pressure", "troponin_high" ], "disease":"mi", "id":"mi_3"},
    {"cf":0.85, "conds": ["st_elevation" ], "disease":"mi", "id":"mi_4"},
    {
      "cf":0.6,
      "conds": ["chest_pain_pressure", "pain_over_20min", "no_relief_rest" ],
      "disease":"mi",
      "id":"mi_5"
    },
    {"cf":0.65, "conds": ["chest_pain_pressure", "sweating", "dyspnea" ], "disease":"mi", "id":"mi_6"},
    {"cf":0.8, "conds": ["chest_pain_exertion", "relief_rest" ], "disease":"angina", "id":"ang_1"},
    {"cf":0.55, "conds": ["chest_pain_pressure", "chest_pain_exertion" ], "disease":"angina", "id":"ang_2"},
    {"cf":0.7, "conds": ["chest_pain_at_rest", "pain_crescendo" ], "disease":"angina", "id":"ang_3"},
    {"cf":0.7, "conds": ["dyspnea_exertion", "leg_swelling", "fatigue" ], "disease":"hf", "id":"hf_1"},
    {"cf":0.75, "conds": ["orthopnea", "leg_swelling" ], "disease":"hf", "id":"hf_2"},
    {"cf":0.7, "conds": ["orthopnea", "pnd" ], "disease":"hf", "id":"hf_3"},
    {"cf":0.5, "conds": ["dyspnea_exertion", "rapid_weight_gain" ], "disease":"hf", "id":"hf_4"},
    {"cf":0.8, "conds": ["bp_high" ], "disease":"htn", "id":"htn_1"},
    {"cf":0.4, "conds": ["headache", "dizziness", "family_htn" ], "disease":"htn", "id":"htn_2"},
    {"cf":0.85, "conds": ["bp_high", "family_htn" ], "disease":"htn", "id":"htn_3"},
    {"cf":0.8, "conds": ["palpitations", "irregular_pulse" ], "disease":"af", "id":"af_1"},
    {"cf":0.4, "conds": ["palpitations", "dizziness", "fatigue" ], "disease":"af", "id":"af_2"},
    {"cf":0.9, "conds": ["ecg_irregular" ], "disease":"af", "id":"af_3"},
    {
      "cf":0.85,
      "conds": ["sharp_chest_pain", "pain_worse_lying", "relief_leaning_forward" ],
      "disease":"pericarditis",
      "id":"per_1"
    },
    {
      "cf":0.6,
      "conds": ["sharp_chest_pain", "recent_viral", "fever" ],
      "disease":"pericarditis",
      "id":"per_2"
    },
    {"cf":0.8, "conds": ["friction_rub" ], "disease":"pericarditis", "id":"per_3"},
    {
      "cf":0.8,
      "conds": ["syncope_exertion", "chest_pain_exertion", "dyspnea_exertion" ],
      "disease":"as",
      "id":"as_1"
    },
    {"cf":0.7, "conds": ["systolic_murmur", "dyspnea_exertion" ], "disease":"as", "id":"as_2"},
    {"cf":0.75, "conds": ["systolic_murmur", "syncope_exertion" ], "disease":"as", "id":"as_3"},
    {"cf":0.6, "conds": ["sudden_dyspnea", "pleuritic_pain" ], "disease":"pe", "id":"pe_1"},
    {
      "cf":0.8,
      "conds": ["sudden_dyspnea", "recent_immobilization", "unilateral_leg_swelling" ],
      "disease":"pe",
      "id":"pe_2"
    },
    {"cf":0.7, "conds": ["sudden_dyspnea", "hemoptysis" ], "disease":"pe", "id":"pe_3"},
    {
      "cf":0.8,
      "conds": ["unilateral_leg_swelling", "calf_pain", "leg_warmth" ],
      "disease":"dvt",
      "id":"dvt_1"
    },
    {
      "cf":0.6,
      "conds": ["unilateral_leg_swelling", "recent_immobilization" ],
      "disease":"dvt",
      "id":"dvt_2"
    }
  ],
  "treatments": [
    {
      "advice":"Emergency care: aspirin if not allergic, urgent ECG/troponin, PCI evaluation.",
      "disease":"mi"
    },
    {
      "advice":"Cardiology visit, stress test, nitrates for relief, control risk factors.",
      "disease":"angina"
    },
    {
      "advice":"Echocardiography, BNP test, diuretics/ACE-inhibitors per physician, limit salt.",
      "disease":"hf"
    },
    {
      "advice":"Repeat BP readings, lifestyle changes (salt, weight, exercise), physician review.",
      "disease":"htn"
    },
    {
      "advice":"12-lead ECG, assess stroke risk (CHA2DS2-VASc), rate/rhythm control per physician.",
      "disease":"af"
    },
    {
      "advice":"Echocardiography, anti-inflammatory treatment under physician supervision.",
      "disease":"pericarditis"
    },
    {"advice":"Echocardiography, avoid heavy exertion, valve replacement evaluation.", "disease":"as"},
    {"advice":"Emergency: CT pulmonary angiography, D-dimer, anticoagulation.", "disease":"pe"},
    {
      "advice":"Doppler ultrasound of the leg, D-dimer, anticoagulation under physician care.",
      "disease":"dvt"
    }
  ]
};
