% ============================================================
%  engine.pl - Inference engine with MYCIN-style Certainty Factors
% ============================================================
:- module(engine, [ask_answer/2, set_answer/2, reset/0, rule_cf/3,
                   disease_cf/2, diagnose/1, next_question/1,
                   active_red_flags/1, risk_score/2, risk_level/2]).
:- use_module(kb).
:- dynamic answer/2.

%% --- working memory ---------------------------------------
reset :- retractall(answer(_, _)).
set_answer(S, CF) :- retractall(answer(S, _)), assertz(answer(S, CF)).
ask_answer(S, CF) :- answer(S, CF), !.
ask_answer(_, 0.0).

%% user choice -> certainty value
choice_cf(yes,   1.0).
choice_cf(maybe, 0.5).
choice_cf(no,    0.0).

%% --- certainty factors ------------------------------------
% CF(conclusion) = CF(rule) * min(CF(evidence))
rule_cf(R, D, CF) :-
    rule(R, D, Conds, RCF),
    maplist(ask_answer, Conds, CFs),
    min_list(CFs, Min), Min > 0.0,
    CF is RCF * Min.

% combine two supporting CFs:  CF1 + CF2 * (1 - CF1)
combine(New, Acc, Out) :- Out is Acc + New * (1.0 - Acc).

disease_cf(D, CF) :-
    disease(D, _),
    findall(C, rule_cf(_, D, C), Cs), Cs \= [],
    foldl(combine, Cs, 0.0, CF).

%% --- differential diagnosis -------------------------------
diagnose(Ranked) :-
    findall(CF-D, disease_cf(D, CF), Pairs),
    keysort(Pairs, Asc), reverse(Asc, Ranked).

%% --- emergency red flags ----------------------------------
active_red_flags(Msgs) :-
    findall(M, ( red_flag(_, Req, M),
                 forall(member(E, Req), (ask_answer(E, V), V >= 0.5)) ), Msgs).

%% --- dialogue: choose the most informative next question ---
% A rule is "alive" until one of its conditions is answered NO.
% Each alive rule containing the symptom adds 1 + 2*(confirmed conditions),
% so questions that can complete a partially confirmed rule come first.
rule_alive(Cs)      :- \+ ( member(C, Cs), answer(C, 0.0) ).
rule_progress(Cs,P) :- aggregate_all(count, ( member(C, Cs), answer(C, V), V > 0.0 ), P).

next_question(S) :-
    findall(Score-Sym,
        ( symptom_of_interest(Sym), \+ answer(Sym, _),
          aggregate_all(sum(W),
              ( rule(_, _, Cs, _), member(Sym, Cs), rule_alive(Cs),
                rule_progress(Cs, P), W is 1 + 2*P ),
              Score),
          Score > 0 ),
        L),
    L \= [], keysort(L, Asc), last(Asc, _-S).

%% --- simplified risk score --------------------------------
risk_score(Factors, Score) :-
    findall(P, ( member(F, Factors), risk_factor(F, P) ), Ps),
    sum_list(Ps, Score).
risk_level(S, low)      :- S =< 3, !.
risk_level(S, moderate) :- S =< 6, !.
risk_level(_, high).
