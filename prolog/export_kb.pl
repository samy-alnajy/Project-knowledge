:- use_module(library(http/json)).
:- use_module(kb).  % run from the prolog/ folder:  swipl -q -g main -t halt export_kb.pl > ../kb-data.js
main :-
  findall(_{id:I,name:N}, disease(I,N), Ds),
  findall(_{id:R,disease:D,conds:Cs,cf:C}, rule(R,D,Cs,C), Rs),
  findall(_{id:I,requires:Rq,message:M}, red_flag(I,Rq,M), Fs),
  findall(_{id:S,text:T}, question(S,T), Qs),
  findall(_{disease:D,advice:A}, treatment(D,A), Ts),
  findall(_{id:F,points:P}, risk_factor(F,P), Rf),
  format("/* Generated from prolog/kb.pl by prolog/export_kb.pl - do not edit by hand. */~nwindow.KB = "),
  json_write_dict(current_output, _{diseases:Ds, rules:Rs, redFlags:Fs, questions:Qs, treatments:Ts, riskFactors:Rf}, [width(110)]),
  format(";~n").
