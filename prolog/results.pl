:- use_module(library(http/json)).
:- use_module(kb). :- use_module(engine). :- use_module(explain).

tc(tc1,'Classic MI',            mi,   [chest_pain_pressure-1.0, pain_radiates-1.0, sweating-1.0, dyspnea-1.0, nausea-0.5, troponin_high-1.0]).
tc(tc2,'Stable angina',         angina,[chest_pain_exertion-1.0, relief_rest-1.0]).
tc(tc3,'Heart failure',         hf,   [dyspnea_exertion-1.0, leg_swelling-1.0, fatigue-1.0, orthopnea-1.0]).
tc(tc4,'Atrial fibrillation',   af,   [palpitations-1.0, irregular_pulse-1.0, dizziness-0.5]).
tc(tc5,'Acute pericarditis',    pericarditis,[sharp_chest_pain-1.0, pain_worse_lying-1.0, relief_leaning_forward-1.0, recent_viral-1.0, fever-1.0]).
tc(tc6,'Pulmonary embolism',    pe,   [sudden_dyspnea-1.0, hemoptysis-1.0, pleuritic_pain-1.0]).
tc(tc7,'Deep vein thrombosis',  dvt,  [unilateral_leg_swelling-1.0, calf_pain-1.0, leg_warmth-1.0, recent_immobilization-1.0]).
tc(tc8,'Aortic stenosis',       as,   [systolic_murmur-1.0, dyspnea_exertion-1.0, syncope_exertion-1.0]).
tc(tc9,'Hypertension',          htn,  [bp_high-1.0, family_htn-1.0]).

run(Id, Name, Exp, As, _{id:Id, name:Name, expected:Exp, answers:AsD, ranked:Rk, top:Top, red_flags:Fl, fired:Fd, pass:Pass}) :-
    reset, forall(member(S-C, As), set_answer(S, C)),
    findall(_{symptom:S, cf:C}, member(S-C, As), AsD),
    diagnose(R),
    findall(_{id:D, name:N, cf:P}, ( member(CF-D, R), disease(D,N), P is round(CF*1000)/10 ), Rk),
    ( R = [_-Top|_] -> true ; Top = none ),
    active_red_flags(Fl),
    how(Top, F0),
    findall(_{rule:Rid, conditions:Cs, rule_cf:RC, contribution:Ct}, member(fired(Rid,Cs,RC,Ct), F0), Fd),
    ( Top == Exp -> Pass = true ; Pass = false ).

main :-
    findall(J, ( tc(I,N,E,A), run(I,N,E,A,J) ), Cases),
    run(mock,'Mixed chest-pain case', none,
        [chest_pain_pressure-1.0, sweating-1.0, dyspnea-1.0, chest_pain_exertion-1.0, relief_rest-1.0, sudden_dyspnea-0.5, pleuritic_pain-1.0], Mock),
    aggregate_all(count, disease(_,_), ND),
    aggregate_all(count, rule(_,_,_,_), NR),
    aggregate_all(count, question(_,_), NQ),
    aggregate_all(count, red_flag(_,_,_), NF),
    findall(_{id:D, name:N, rules:C},
            ( disease(D,N), aggregate_all(count, rule(_,D,_,_), C) ), PerD),
    reset, set_answer(chest_pain_pressure,1.0), next_question(Q1), question(Q1,QT1), why(Q1, W1),
    risk_score([age_55_plus, smoker, diabetes, hypertension], Sc), risk_level(Sc, Lv),
    open('../results.json', write, Out),
    json_write_dict(Out, _{mock:Mock, cases:Cases, n_diseases:ND, n_rules:NR, n_questions:NQ, n_flags:NF, per_disease:PerD,
                           q1:_{symptom:Q1, text:QT1, why:W1}, risk:_{score:Sc, level:Lv, factors:[age_55_plus,smoker,diabetes,hypertension]}}, [width(0)]),
    close(Out).
