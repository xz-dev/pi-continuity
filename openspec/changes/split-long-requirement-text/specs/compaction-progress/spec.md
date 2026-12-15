## MODIFIED Requirements

### Requirement: Phase and size information

The widget SHALL identify the extraction phase (preparing, waiting for the model, receiving the model response, bounded snapshot scan/read when agentic extraction is active, or validating/rendering) and SHALL include the extraction request size (estimated prompt tokens) once known. While the model response is streaming, the widget SHALL show the estimated received response tokens so the user can see forward progress during the LLM call.

#### Scenario: Waiting phase shows request size

- **WHEN** the extraction prompt has been assembled and a model call has started
- **THEN** the widget shows a waiting-for-model phase with the estimated prompt token count and elapsed time

#### Scenario: Streaming phase shows received tokens

- **WHEN** the model response streams text deltas
- **THEN** the widget updates to a receiving phase showing an estimate of tokens received so far

#### Scenario: Agentic snapshot exploration is visible

- **WHEN** agentic extraction is executing host-controlled snapshot scan/read or validation between model rounds
- **THEN** the widget identifies that bounded snapshot exploration or validation is in progress
- **AND** no snapshot content or path is required in the progress display

#### Scenario: Buffered provider degrades gracefully

- **WHEN** the provider or gateway delivers the response non-incrementally (no intermediate deltas)
- **THEN** the widget simply jumps from waiting to the next phase and no error is surfaced

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Multiple agentic model rounds SHALL update the same transient widget rather than creating persistent or duplicate progress state; host-side snapshot scan/read work SHALL be distinguishable from waiting for a provider response.
