// Thin host-side bridge from (sectionId, workflowId) to the real top-level
// new-architecture start component. This file only imports and renders --
// all reusable workflow logic stays in the top-level workflow/shared
// packages. A workflow only appears here once it genuinely has a real
// start implementation; there is no fallback to apps/verticals/**.
//
// Every import below is a real top-level workflow's own start component,
// matching @mailmypdf/workflows' WORKFLOW_EXECUTION_REGISTRY "executable"
// entries exactly -- do not add an entry here without a matching registry
// record, and do not add a registry record without a real entry here.

import type { ComponentType } from "react"
import NoticeResponseWorkflow from "@mailmypdf/notice-respond/shared/NoticeResponseWorkflow"
import { getNoticeResponseFactoryArtifact } from "@mailmypdf/workflows"
import { workflowById } from "@mailmypdf/workflows/canonical-registry"

import AppealCarInsuranceClaimStart from "@mailmypdf/appeal-mail/workflows/appeal-car-insurance-claim/start"
import AppealEddDisqualificationStart from "@mailmypdf/appeal-mail/workflows/appeal-edd-disqualification/start"
import AppealFinancialAidDecisionStart from "@mailmypdf/appeal-mail/workflows/appeal-financial-aid-decision/start"
import AppealGovernmentDecisionStart from "@mailmypdf/appeal-mail/workflows/appeal-government-decision/start"
import AppealDeniedClaimStart from "@mailmypdf/appeal-mail/workflows/appeal-denied-claim/start"
import AppealDentalInsuranceDenialStart from "@mailmypdf/appeal-mail/workflows/appeal-dental-insurance-denial/start"
import AppealInsuranceClaimDenialStart from "@mailmypdf/appeal-mail/workflows/appeal-insurance-claim-denial/start"
import AppealInsuranceCoverageDenialStart from "@mailmypdf/appeal-mail/workflows/appeal-insurance-coverage-denial/start"
import AppealLifeInsuranceDenialStart from "@mailmypdf/appeal-mail/workflows/appeal-life-insurance-denial/start"
import AppealMedicalInsuranceDenialStart from "@mailmypdf/appeal-mail/workflows/appeal-medical-insurance-denial/start"
import AppealMedicalNecessityDenialStart from "@mailmypdf/appeal-mail/workflows/appeal-medical-necessity-denial/start"
import AppealOutOfNetworkDenialStart from "@mailmypdf/appeal-mail/workflows/appeal-out-of-network-denial/start"
import AppealPriorAuthorizationDenialStart from "@mailmypdf/appeal-mail/workflows/appeal-prior-authorization-denial/start"
import AppealSsdiDenialStart from "@mailmypdf/appeal-mail/workflows/appeal-ssdi-denial/start"
import AppealSsiDenialStart from "@mailmypdf/appeal-mail/workflows/appeal-ssi-denial/start"
import AppealTimelyFilingDenialStart from "@mailmypdf/appeal-mail/workflows/appeal-timely-filing-denial/start"
import EquifaxDisputeStart from "@mailmypdf/dispute-mail-section/workflows/equifax-dispute/start"
import ExperianDisputeStart from "@mailmypdf/dispute-mail-section/workflows/experian-dispute/start"
import TransunionDisputeStart from "@mailmypdf/dispute-mail-section/workflows/transunion-dispute/start"
import ImmigrationFilingCoverLetterStart from "@mailmypdf/immigration-mail/workflows/immigration-filing-cover-letter/start"
import ImmigrationRfeResponseStart from "@/components/immigration-rfe-response-start"
import Cp2000ResponseStart from "@mailmypdf/notice-respond/workflows/cp2000-response/start"
import Cp504ResponseStart from "@mailmypdf/notice-respond/workflows/cp504-response/start"
import IrsBalanceDueNoticeResponseStart from "@mailmypdf/notice-respond/workflows/irs-balance-due-notice-response/start"
import IrsPenaltyNoticeResponseStart from "@mailmypdf/notice-respond/workflows/irs-penalty-notice-response/start"
import AgencyRecordsRequestStart from "@mailmypdf/records-request/workflows/agency-records-request/start"
import GovernmentDocumentsRequestStart from "@mailmypdf/records-request/workflows/government-documents-request/start"
import OpenRecordsRequestStart from "@mailmypdf/records-request/workflows/open-records-request/start"
import PublicInformationRequestStart from "@mailmypdf/records-request/workflows/public-information-request/start"
import PublicRecordsRequestStart from "@mailmypdf/records-request/workflows/public-records-request/start"
import { SecuredTransactionEligibilityIntake as SecuredTransactionEligibilityStart } from "@mailmypdf/secured-transactions-section/workflows/secured-transaction-eligibility/start/EligibilityIntake"
import NameCapacityResolutionStart from "@mailmypdf/secured-transactions-section/workflows/name-capacity-resolution/start"
import ObligationValueStart from "@mailmypdf/secured-transactions-section/workflows/obligation-value/start"
import PrivateOfficeWorkflowStart from "@/components/private-office-workflow-start"

const WORKFLOW_START_COMPONENTS: Readonly<Record<string, ComponentType>> = {
  "appeal-mail:appeal-car-insurance-claim": AppealCarInsuranceClaimStart,
  "appeal-mail:appeal-edd-disqualification": AppealEddDisqualificationStart,
  "appeal-mail:appeal-financial-aid-decision": AppealFinancialAidDecisionStart,
  "appeal-mail:appeal-government-decision": AppealGovernmentDecisionStart,
  "appeal-mail:appeal-denied-claim": AppealDeniedClaimStart,
  "appeal-mail:appeal-dental-insurance-denial": AppealDentalInsuranceDenialStart,
  "appeal-mail:appeal-insurance-claim-denial": AppealInsuranceClaimDenialStart,
  "appeal-mail:appeal-insurance-coverage-denial": AppealInsuranceCoverageDenialStart,
  "appeal-mail:appeal-life-insurance-denial": AppealLifeInsuranceDenialStart,
  "appeal-mail:appeal-medical-insurance-denial": AppealMedicalInsuranceDenialStart,
  "appeal-mail:appeal-medical-necessity-denial": AppealMedicalNecessityDenialStart,
  "appeal-mail:appeal-out-of-network-denial": AppealOutOfNetworkDenialStart,
  "appeal-mail:appeal-prior-authorization-denial": AppealPriorAuthorizationDenialStart,
  "appeal-mail:appeal-ssdi-denial": AppealSsdiDenialStart,
  "appeal-mail:appeal-ssi-denial": AppealSsiDenialStart,
  "appeal-mail:appeal-timely-filing-denial": AppealTimelyFilingDenialStart,
  "dispute-mail:equifax-dispute": EquifaxDisputeStart,
  "dispute-mail:experian-dispute": ExperianDisputeStart,
  "dispute-mail:transunion-dispute": TransunionDisputeStart,
  "immigration-mail:immigration-filing-cover-letter": ImmigrationFilingCoverLetterStart,
  "immigration-mail:uscis-rfe-response": ImmigrationRfeResponseStart,
  "immigration-mail:i-485-rfe-response": ImmigrationRfeResponseStart,
  "immigration-mail:h-1b-rfe-response": ImmigrationRfeResponseStart,
  "immigration-mail:eb-1-rfe-response": ImmigrationRfeResponseStart,
  "notice-respond:cp2000-response": Cp2000ResponseStart,
  "notice-respond:cp504-response": Cp504ResponseStart,
  "notice-respond:irs-balance-due-notice-response": IrsBalanceDueNoticeResponseStart,
  "notice-respond:irs-penalty-notice-response": IrsPenaltyNoticeResponseStart,
  "records-request:agency-records-request": AgencyRecordsRequestStart,
  "records-request:government-documents-request": GovernmentDocumentsRequestStart,
  "records-request:open-records-request": OpenRecordsRequestStart,
  "records-request:public-information-request": PublicInformationRequestStart,
  "records-request:public-records-request": PublicRecordsRequestStart,
  "secured-transactions:secured-transaction-eligibility": SecuredTransactionEligibilityStart,
  "secured-transactions:name-capacity-resolution": NameCapacityResolutionStart,
  "secured-transactions:obligation-value": ObligationValueStart,
  "private-office:beneficiary-information-request": PrivateOfficeWorkflowStart,
  "private-office:estate-property-dispute": PrivateOfficeWorkflowStart,
  "private-office:fiduciary-duty-concern": PrivateOfficeWorkflowStart,
  "private-office:probate-records-investigation": PrivateOfficeWorkflowStart,
  "private-office:property-estate-reconstruction": PrivateOfficeWorkflowStart,
  "private-office:probate-estate-administration": PrivateOfficeWorkflowStart,
  "private-office:probate-executor-document-request": PrivateOfficeWorkflowStart,
  "private-office:probate-creditor-notice": PrivateOfficeWorkflowStart,
  "private-office:probate-beneficiary-update": PrivateOfficeWorkflowStart,
  "private-office:family-trust-asset-inventory": PrivateOfficeWorkflowStart,
  "private-office:family-trust-distribution-request": PrivateOfficeWorkflowStart,
  "private-office:family-trust-beneficiary-communication": PrivateOfficeWorkflowStart,
  "private-office:family-trust-successor-trustee-transition": PrivateOfficeWorkflowStart,
  "private-office:trust-accounting-demand": PrivateOfficeWorkflowStart,
  "private-office:trust-beneficiary-notice": PrivateOfficeWorkflowStart,
}

// Profile-driven Notice Respond workflows share a reviewed factory runtime.
// Never mount unknown or factory-unready definitions as executable UI.
const FACTORY_FAMILY_COMPONENTS = new Map<string, ComponentType>()

export function workflowStartComponent(sectionId: string, workflowId: string): ComponentType | undefined {
  const staticComponent = WORKFLOW_START_COMPONENTS[`${sectionId}:${workflowId}`]
  if (staticComponent) return staticComponent

  const canonical = workflowById(`${sectionId}/${workflowId}`)
  if (
    canonical?.execution?.kind !== "platform" ||
    canonical.execution.policyFamily !== "notice-response" ||
    canonical.sectionId !== "notice-respond"
  ) return undefined

  const artifact = getNoticeResponseFactoryArtifact(workflowId)
  if (!artifact?.factoryReady || artifact.canonicalId !== canonical.id) return undefined

  const key = `notice-response:${workflowId}`
  const cached = FACTORY_FAMILY_COMPONENTS.get(key)
  if (cached) return cached
  const Component = () => (
    <NoticeResponseWorkflow
      config={{ ...artifact.startConfig, backHref: canonical.workspaceHref }}
    />
  )
  FACTORY_FAMILY_COMPONENTS.set(key, Component)
  return Component
}
