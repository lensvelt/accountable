import { useState } from 'react'
import { useSaveDeal, type DealFields } from '../../../api/deals'
import type { Deal, Stage } from '../../../api/types'
import { SelectField, TextField, type FormState } from '../../../components/Field'
import { changedFields, FormDialog } from '../../../components/FormDialog'
import { RecordPicker } from '../../../components/RecordPicker'
import { readNumber, today } from '../../../lib/format'
import { isClosed, STAGES, USUAL_PROBABILITY } from '../../../lib/stages'
import { useContactOptions, useOrganizationOptions } from '../shared/options'

type DealFormProps = {
  deal?: Deal
  /** What to fill in when adding from a column or another record's page. */
  start?: Partial<Pick<Deal, 'stage' | 'organization_id' | 'main_contact_id'>>
  onClose: () => void
}

type Values = {
  name: string
  organization_id: number | null
  main_contact_id: number | null
  value: string
  stage: Stage
  probability: string
  close_date: string
  // Whether the salesperson set these, or they only follow the stage.
  probabilityByHand: boolean
  closeDateByHand: boolean
}

const valuesOf = (deal: Deal): Values => ({
  name: deal.name,
  organization_id: deal.organization_id,
  main_contact_id: deal.main_contact_id,
  value: String(deal.value),
  stage: deal.stage,
  probability: String(deal.probability),
  close_date: deal.close_date ?? '',
  probabilityByHand: false,
  closeDateByHand: false,
})

function newValues(start: DealFormProps['start'] = {}): Values {
  const { stage = 'New', organization_id = null, main_contact_id = null } = start
  return {
    name: '',
    organization_id,
    main_contact_id,
    value: '',
    stage,
    probability: String(USUAL_PROBABILITY[stage]),
    close_date: isClosed(stage) ? today() : '',
    probabilityByHand: false,
    closeDateByHand: false,
  }
}

/** Shows at once what the server will do when the stage changes. */
export function withStage(values: Values, stage: Stage, initial: Values): Partial<Values> {
  const back = stage === initial.stage
  const changes: Partial<Values> = {
    stage,
    probability: back ? initial.probability : String(USUAL_PROBABILITY[stage]),
    probabilityByHand: false,
  }
  if (!values.closeDateByHand) {
    if (back) changes.close_date = initial.close_date
    else if (isClosed(stage)) changes.close_date = today()
    else changes.close_date = isClosed(initial.stage) ? '' : initial.close_date
  }
  return changes
}

/** Only what the salesperson chose, so the server can tell it from what follows the stage. */
function fieldsToSend(values: Values, initial: Values, adding: boolean): DealFields {
  const { probability, close_date, probabilityByHand, closeDateByHand, value, ...rest } = values
  const { value: startedValue, ...started } = initial
  const fields: DealFields = adding ? rest : changedFields(rest, started as typeof rest)
  if (adding || value !== startedValue) fields.value = readNumber(value)
  if (probabilityByHand) fields.probability = readNumber(probability)
  if (closeDateByHand) fields.close_date = close_date || null
  return fields
}

const DATE_LABEL: Partial<Record<Stage, string>> = { Won: 'Date won', Lost: 'Date lost' }

export function DealForm({ deal, start, onClose }: DealFormProps) {
  const { mutateAsync } = useSaveDeal(deal?.id)
  // Kept as it was when the form opened, so only what is changed here gets sent.
  const [initial] = useState(() => (deal ? valuesOf(deal) : newValues(start)))
  return (
    <FormDialog
      title={deal ? 'Edit deal' : 'Add deal'}
      saveLabel="Save deal"
      savedMessage="Deal saved"
      initial={initial}
      save={(values) => mutateAsync(fieldsToSend(values, initial, !deal))}
      onClose={onClose}
    >
      {(form) => <DealFormFields form={form} initial={initial} deal={deal} />}
    </FormDialog>
  )
}

type DealFormFieldsProps = { form: FormState<Values>; initial: Values; deal?: Deal }

function DealFormFields({ form, initial, deal }: DealFormFieldsProps) {
  const { values, errors, set } = form
  const organizations = useOrganizationOptions()
  const contacts = useContactOptions(values.organization_id)
  const stageForm = {
    ...form,
    set: ({ stage }: Partial<Values>) => stage && set(withStage(values, stage, initial)),
  }
  const probabilityForm = {
    ...form,
    set: (changes: Partial<Values>) => set({ ...changes, probabilityByHand: true }),
  }
  const dateForm = {
    ...form,
    set: (changes: Partial<Values>) => set({ ...changes, closeDateByHand: true }),
  }
  // A deal whose organization was deleted can stay without one.
  const organizationNeeded = !deal || deal.organization_id !== null
  const closed = isClosed(values.stage)

  return (
    <>
      <TextField form={form} name="name" label="Name" required className="col-span-2" />
      <RecordPicker
        label="Organization"
        noun="organization"
        required={organizationNeeded}
        groups={[{ options: organizations }]}
        value={values.organization_id}
        onChange={(organization_id) => set({ organization_id })}
        error={errors.organization_id}
      />
      <TextField form={form} name="value" label="Value in US dollars" required numeric />
      <RecordPicker
        label="Main contact"
        noun="contact"
        groups={contacts}
        value={values.main_contact_id}
        onChange={(main_contact_id) => set({ main_contact_id })}
        error={errors.main_contact_id}
      />
      <SelectField form={stageForm} name="stage" label="Stage" options={STAGES} />
      <TextField
        form={probabilityForm}
        name="probability"
        label="Probability, %"
        numeric
        disabled={closed}
      />
      <TextField
        form={dateForm}
        name="close_date"
        label={DATE_LABEL[values.stage] ?? 'Expected close date'}
        type="date"
        max={closed ? today() : undefined}
        required={closed}
      />
    </>
  )
}
