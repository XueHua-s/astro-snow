---- MODULE AsyncTaskStateMachine ----
(* Minimal TLA+ template for epoch-guarded async tasks with cancel + 504 retry.
   Run with TLC when modeling cross-process or protocol-level state spaces:
     tlc AsyncTaskStateMachine.tla
*)
EXTENDS Naturals

CONSTANTS MaxEpoch
ASSUME MaxEpoch \in Nat \ {0}

VARIABLES
  epoch,          \* Latest submitted task epoch (0 = none)
  status,         \* Function [1..MaxEpoch -> {"IDLE","PENDING","COMMITTED","CANCELLED","FAILED"}]
  commitCount,    \* Function [1..MaxEpoch -> Nat] (guards at-most-once commit)
  appliedEpoch,   \* Highest epoch reflected in committed state
  isLoading       \* UI/controller loading indicator

vars == <<epoch, status, commitCount, appliedEpoch, isLoading>>

Init ==
  /\ epoch = 0
  /\ status = [e \in 1..MaxEpoch |-> "IDLE"]
  /\ commitCount = [e \in 1..MaxEpoch |-> 0]
  /\ appliedEpoch = 0
  /\ isLoading = FALSE

Submit ==
  /\ epoch < MaxEpoch
  /\ LET next == epoch + 1 IN
     /\ epoch' = next
     /\ status' = [status EXCEPT ![next] = "PENDING"]
     /\ isLoading' = TRUE
     /\ UNCHANGED <<commitCount, appliedEpoch>>

CancelActive ==
  /\ epoch > 0
  /\ status[epoch] = "PENDING"
  /\ status' = [status EXCEPT ![epoch] = "CANCELLED"]
  /\ isLoading' = FALSE
  /\ UNCHANGED <<epoch, commitCount, appliedEpoch>>

\* Response for epoch e (including late attempt #1 after 504 retry #2).
Complete(e) ==
  /\ e \in 1..epoch
  /\ IF e = epoch /\ status[e] = "PENDING"
     THEN /\ status' = [status EXCEPT ![e] = "COMMITTED"]
          /\ commitCount' = [commitCount EXCEPT ![e] = @ + 1]
          /\ appliedEpoch' = e
          /\ isLoading' = FALSE
          /\ UNCHANGED epoch
     ELSE UNCHANGED vars

TimeoutFail(e) ==
  /\ e \in 1..epoch
  /\ IF e = epoch /\ status[e] = "PENDING"
     THEN /\ status' = [status EXCEPT ![e] = "FAILED"]
          /\ isLoading' = FALSE
          /\ UNCHANGED <<epoch, commitCount, appliedEpoch>>
     ELSE UNCHANGED vars

Next ==
  \/ Submit
  \/ CancelActive
  \/ \E e \in 1..MaxEpoch : Complete(e) \/ TimeoutFail(e)

Spec == Init /\ [][Next]_vars

\* ---- Inviolable Safety Invariants ----
NoCancelledCommit ==
  \A e \in 1..MaxEpoch : status[e] = "CANCELLED" => commitCount[e] = 0

AtMostOnceCommit ==
  \A e \in 1..MaxEpoch : commitCount[e] <= 1

MonotonicAppliedEpoch ==
  appliedEpoch <= epoch

LoadingMatchesActivePending ==
  isLoading <=> (epoch > 0 /\ status[epoch] = "PENDING")
====
