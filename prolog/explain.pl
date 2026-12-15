% ============================================================
%  explain.pl - Explanation facility (WHY / HOW)
% ============================================================
:- module(explain, [how/2, why/2]).
:- use_module(kb).
:- use_module(engine).

% HOW: which rules fired for a disease and with what contribution
how(D, Fired) :-
    findall(fired(R, Conds, RCF, CF),
            ( rule(R, D, Conds, RCF), rule_cf(R, D, CF) ), Fired).

% WHY: why is symptom S being asked? -> diseases whose rules use it
why(S, Diseases) :-
    findall(Name, ( rule(_, D, Cs, _), member(S, Cs), disease(D, Name) ), L),
    sort(L, Diseases).
