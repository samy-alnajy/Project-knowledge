% ============================================================
%  server.pl - HTTP/JSON API + static web UI (SWI-Prolog library(http))
%  Run from the project root:   swipl prolog/server.pl
%  (or from inside prolog/):    swipl server.pl
%  Open:  http://localhost:8080
% ============================================================
:- use_module(library(http/thread_httpd)).
:- use_module(library(http/http_dispatch)).
:- use_module(library(http/http_json)).
:- use_module(library(http/http_files)).
:- use_module(library(http/http_parameters)).
:- use_module(library(http/http_cors)).
:- use_module(library(filesex)).
:- use_module(kb). :- use_module(engine). :- use_module(explain).

% ---- location of the frontend (the repository root, one level above this file) ----
:- dynamic web_root/1.
:- prolog_load_context(directory, D),
   directory_file_path(D, '..', W0),
   absolute_file_name(W0, W),
   assertz(web_root(W)).

% ---- routes ----
:- http_handler(root(.),            serve_static,        [prefix]).
:- http_handler(root(api/start),    safe(h_start),       [method(post)]).
:- http_handler(root(api/answer),   safe(h_answer),      [method(post)]).
:- http_handler(root(api/diagnose), safe(h_diagnose),    [method(get)]).
:- http_handler(root(api/explain),  safe(h_explain),     [method(get)]).
:- http_handler(root(api/why),      safe(h_why),         [method(get)]).
:- http_handler(root(api/risk),     safe(h_risk),        [method(post)]).

serve_static(Req) :-
    web_root(Dir),
    http_reply_from_files(Dir, [indexes(['index.html'])], Req), !.
serve_static(Req) :-
    http_404([], Req).

% ---- wrapper: CORS-safe JSON + clear errors ----
safe(Handler, Req) :-
    cors_enable(Req, [methods([get, post, options])]),
    catch(call(Handler, Req), E, error_reply(E)).

error_reply(error(domain_error(choice, C), _)) :- !,
    format(atom(M), 'Unknown choice: ~w (use yes, maybe or no)', [C]),
    reply_json_dict(_{error:M}, [status(400)]).
error_reply(E) :-
    message_to_codes_(E, M),
    reply_json_dict(_{error:M}, [status(400)]).
message_to_codes_(E, M) :- format(atom(M), '~q', [E]).

% ---- handlers ----
h_start(Req) :-
    ( memberchk(content_length(L), Req), L > 0      % consume an optional request body
    -> catch(http_read_json_dict(Req, _), _, true) ; true ),
    reset,
    ( next_question(Q) -> question(Q, Text) ; Q = null, Text = "" ),
    reply_json_dict(_{status:started, symptom:Q, text:Text}).

h_answer(Req) :-
    http_read_json_dict(Req, D),
    atom_string(S, D.symptom), atom_string(C, D.choice),
    ( choice(C, CF) -> true ; throw(error(domain_error(choice, C), _)) ),
    ( question(S, _) -> true ; throw(error(domain_error(symptom, S), _)) ),
    set_answer(S, CF),
    ( next_question(Q) -> question(Q, T), Next = _{symptom:Q, text:T} ; Next = null ),
    active_flags(Flags),
    reply_json_dict(_{next:Next, red_flags:Flags}).

h_diagnose(_) :-
    diagnose(R),
    findall(_{id:D, name:N, cf:CF, advice:A},
            ( member(CF-D, R), disease(D, N), treatment(D, A) ), Out),
    active_flags(Flags),
    reply_json_dict(_{diagnosis:Out, red_flags:Flags}).

h_explain(Req) :-
    http_parameters(Req, [disease(D, [atom])]),
    how(D, Fired),
    findall(_{rule:R, conditions:Cs, rule_cf:RCF, contribution:CF},
            member(fired(R, Cs, RCF, CF), Fired), Out),
    reply_json_dict(_{disease:D, fired_rules:Out}).

h_why(Req) :-
    http_parameters(Req, [symptom(S, [atom])]),
    why(S, Names),
    reply_json_dict(_{symptom:S, diseases:Names}).

h_risk(Req) :-
    http_read_json_dict(Req, D),
    maplist([S,A]>>atom_string(A,S), D.factors, Fs),
    risk_score(Fs, Sc), risk_level(Sc, L),
    reply_json_dict(_{score:Sc, level:L}).

choice(yes, 1.0). choice(maybe, 0.5). choice(no, 0.0).

% red flags as {id, message} objects (same condition as engine:active_red_flags/1)
active_flags(Fs) :-
    findall(_{id:Id, message:M},
            ( red_flag(Id, Req, M),
              forall(member(E, Req), (ask_answer(E, V), V >= 0.5)) ),
            Fs).

:- initialization(server, main).
server :- http_server(http_dispatch, [port(8080)]),
          format("CardioDx running on http://localhost:8080~n"),
          thread_get_message(_).
