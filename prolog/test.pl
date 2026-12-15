:- use_module(kb). :- use_module(engine). :- use_module(explain).

case(Name, Answers) :-
    reset, forall(member(S-C, Answers), set_answer(S, C)),
    format("~n=== ~w ===~n", [Name]),
    diagnose(R),
    forall(member(CF-D, R), ( disease(D, N), P is round(CF*100), format("  ~w: ~d%~n", [N, P]) )),
    active_red_flags(F), ( F == [] -> true ; forall(member(M, F), format("  !! ~w~n", [M])) ).

:- initialization(main).
main :-
    case('TC1 Classic MI', [chest_pain_pressure-1.0, pain_radiates-1.0, sweating-1.0, dyspnea-1.0, nausea-0.5, troponin_high-1.0]),
    case('TC2 Stable angina', [chest_pain_exertion-1.0, relief_rest-1.0]),
    case('TC3 Heart failure', [dyspnea_exertion-1.0, leg_swelling-1.0, fatigue-1.0, orthopnea-1.0]),
    case('TC4 AF', [palpitations-1.0, irregular_pulse-1.0, dizziness-0.5]),
    case('TC5 Pericarditis', [sharp_chest_pain-1.0, pain_worse_lying-1.0, relief_leaning_forward-1.0, recent_viral-1.0, fever-1.0]),
    case('TC6 Pulmonary embolism', [sudden_dyspnea-1.0, hemoptysis-1.0, pleuritic_pain-1.0]),
    case('TC7 DVT', [unilateral_leg_swelling-1.0, calf_pain-1.0, leg_warmth-1.0, recent_immobilization-1.0]),
    case('TC8 Aortic stenosis', [systolic_murmur-1.0, dyspnea_exertion-1.0, syncope_exertion-1.0]),
    case('TC9 Hypertension', [bp_high-1.0, family_htn-1.0]),
    reset, set_answer(chest_pain_pressure, 1.0), next_question(Q), format("~nnext_question after chest pain: ~w~n", [Q]),
    why(pain_radiates, W), format("why(pain_radiates): ~w~n", [W]),
    risk_score([age_55_plus, smoker, diabetes, hypertension], S), risk_level(S, L), format("risk: ~w -> ~w~n", [S, L]),
    set_answer(chest_pain_pressure,1.0), set_answer(pain_radiates,1.0), set_answer(sweating,1.0),
    how(mi, H), format("how(mi): ~w~n", [H]),
    halt.
