@lab-safety @build-surface @surface-lean-42i @domain-surface-safety @axiom-audit
Feature: Safety Data Sheet - Lean 42i experiment build surface
  As an operator deploying a Lean experiment version
  I want the build and witness path declared before it runs
  So that compiling experiment code is a priced, contained action

  Rule: §1 The surface is the local Lean build of two repositories
    Scenario: the repositories and pins are declared
      Given the experiment repositories "lean-42i" and "lean-42i-lab"
      When I read "lean-toolchain" and "lake-manifest.json"
      Then the toolchain is "leanprover/lean4:v4.36.0"
      And Mathlib is pinned by commit "fc4f59e577feb1a4956671bc04ac18aaaf8cd842"
      And the surface opens no listening socket

  Rule: §2 Compiling is executing
    Scenario: elaboration runs code with the caller's authority
      Given a Lean source file in the workspace
      When I run "lake env lean <file>"
      Then "elab" macros and "#eval" commands in the file execute
      And the process runs with the invoking user's permissions

  Rule: §3 The artifact set is the workspace
    Scenario: build outputs stay inside the checkout
      Given a clean checkout of an experiment repository
      When I run "lake build"
      Then oleans and intermediates are written under ".lake/build"
      And dependency sources are written under ".lake/packages"

  Rule: §4 The only egress is the dependency fetch
    Scenario: Lake clones pinned packages
      Given a dependency named in "lake-manifest.json" that is absent
      When I run "lake build"
      Then Lake fetches the pinned package from its declared remote
      And the experiment scripts open no other connection

  Rule: §5 A failed build is a typed refusal
    Scenario: a toolchain mismatch produces no witness
      Given a toolchain other than the pinned one
      When I run "lake build"
      Then the build refuses before producing an olean
      And no receipt is written for the refused build

  Rule: §6 Disposal separates artifacts from receipts
    Scenario: build state is disposable and receipts are not
      Given a built workspace with a receipt
      When I remove ".lake/build"
      Then the sources and the receipt remain
      And a rebuild with the pinned toolchain reproduces the oleans

  Rule: §7 The axiom audit is the trust check
    Scenario: an admitted proof is refused
      Given a module whose target contains "sorry"
      When the axiom audit runs "#print axioms"
      Then "sorryAx" appears in the axiom list
      And the version is refused

    Scenario: native_decide is a declared trust
      Given a target proved with "native_decide"
      When the axiom audit runs
      Then "Lean.ofReduceBool" appears in the axiom list
      And the version is refused unless the trust is declared

    Scenario: a custom axiom is not a foundation
      Given a file declaring an "axiom" of its own
      When the axiom audit runs
      Then the axiom's name appears in the axiom list
      And the version is refused

    Scenario: an imported olean is trusted bytes
      Given an olean imported from a dependency
      When the build loads it
      Then the source is not re-checked
      And the manifest hash is the only evidence of its content
