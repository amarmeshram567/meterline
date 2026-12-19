import { AlertCircle, Copy, Layers, Trash2 } from "lucide-react";
import Badge from "../common/Badge.jsx";
import Button from "../common/Button.jsx";
import Field from "../common/Field.jsx";
import { FIELD_ORIGIN } from "../../features/workload/workloadModel.js";

function OriginBadge({ origin }) {
  if (origin === FIELD_ORIGIN.INFERRED) {
    return <Badge tone="inferred">AI inferred, please confirm</Badge>;
  }
  if (origin === FIELD_ORIGIN.ESTIMATED) {
    return <Badge tone="estimated">Estimated</Badge>;
  }
  return null;
}

function NumberField({
  label,
  field,
  line,
  errors,
  onChange,
  helper,
  origin,
  inputMode = "numeric",
  placeholder,
}) {
  return (
    <Field
      label={label}
      helper={helper}
      error={errors[field]}
      badge={<OriginBadge origin={origin} />}
      render={(controlProps) => (
        <input
          {...controlProps}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          placeholder={placeholder}
          className={`${controlProps.className} tabular-nums`}
          value={line[field] ?? ""}
          onChange={(event) => onChange({ [field]: event.target.value })}
        />
      )}
    />
  );
}

/**
 * Editor for one workload line. It is controlled: the parent owns the values and the
 * validation errors, so the builder and the AI review share one implementation.
 */
export default function WorkloadLineEditor({
  index,
  line,
  providers = [],
  models = [],
  taskTypes = [],
  qualityRequirements = [],
  errors = {},
  onChange,
  onDuplicate,
  onDelete,
  canDelete = true,
  canDuplicate = true,
}) {
  const providerModels = models.filter((model) => model.provider === line.provider);
  const selectedModel = providerModels.find((model) => model.id === line.modelId);
  const origin = line.origin ?? {};
  const errorCount = Object.keys(errors).filter((key) => Boolean(errors[key])).length;

  const tierLabel = selectedModel?.tier
    ? `${selectedModel.tier[0].toUpperCase()}${selectedModel.tier.slice(1)} tier model`
    : undefined;

  return (
    <fieldset
      className={`space-y-5 rounded-2xl border bg-[#11151B] p-5 transition-colors sm:p-6 ${errorCount > 0 ? "border-rose-500/40" : "border-white/10 hover:border-[#E5B94C]/25"
        }`}
    >
      <legend className="sr-only">Workload {index + 1}</legend>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5B94C]/30 bg-[#E5B94C]/10 text-[#E5B94C]">
            <Layers aria-hidden="true" className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-white sm:text-base">
              Workload {index + 1}
              {selectedModel ? (
                <span className="ml-2 font-normal text-zinc-400">· {selectedModel.label}</span>
              ) : null}
            </h3>
          </div>
          {errorCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-300">
              <AlertCircle aria-hidden="true" className="h-3 w-3" />
              {errorCount} {errorCount === 1 ? "issue" : "issues"}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          {onDuplicate ? (
            <Button
              variant="ghost"
              onClick={onDuplicate}
              disabled={!canDuplicate}
              className="px-3 py-1.5 text-xs"
              aria-label={`Duplicate workload ${index + 1}`}
            >
              <Copy aria-hidden="true" className="h-3.5 w-3.5" />
              Duplicate
            </Button>
          ) : null}
          <Button
            variant="danger"
            onClick={onDelete}
            disabled={!canDelete}
            className="px-3 py-1.5 text-xs"
            aria-label={`Delete workload ${index + 1}`}
          >
            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>

      {/* Form Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        <Field
          label="Provider"
          error={errors.provider}
          render={(controlProps) => (
            <select
              {...controlProps}
              value={line.provider}
              onChange={(event) => onChange({ provider: event.target.value, modelId: "" })}
            >
              {providers.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.label}
                </option>
              ))}
            </select>
          )}
        />

        <Field
          label="Current model"
          error={errors.modelId}
          helper={tierLabel}
          badge={
            selectedModel?.verification === "pending_api_check" ? (
              <Badge tone="pending">Not yet confirmed against the API</Badge>
            ) : selectedModel ? (
              <Badge tone="verified">From official docs</Badge>
            ) : null
          }
          render={(controlProps) => (
            <select
              {...controlProps}
              value={line.modelId}
              onChange={(event) => onChange({ modelId: event.target.value })}
            >
              <option value="">Choose a model</option>
              {providerModels.map((model) => (
                <option key={model.id} value={model.id} disabled={model.priced === false}>
                  {model.label} ({model.id})
                  {model.priced === false ? " — no verified price yet" : ""}
                </option>
              ))}
            </select>
          )}
        />

        <NumberField
          label="Monthly requests"
          field="monthlyRequests"
          line={line}
          errors={errors}
          origin={origin.monthlyRequests}
          onChange={onChange}
          placeholder="40000"
          helper="Requests per month, for example 40000."
        />

        <NumberField
          label="Average input tokens per request"
          field="avgInputTokens"
          line={line}
          errors={errors}
          origin={origin.avgInputTokens}
          onChange={onChange}
          placeholder="800"
          helper="Prompt size, including system prompt and context."
        />

        <NumberField
          label="Average output tokens per request"
          field="avgOutputTokens"
          line={line}
          errors={errors}
          origin={origin.avgOutputTokens}
          onChange={onChange}
          placeholder="250"
          helper="Typical response length."
        />

        <Field
          label="Task type"
          error={errors.taskType}
          render={(controlProps) => (
            <select
              {...controlProps}
              value={line.taskType}
              onChange={(event) => onChange({ taskType: event.target.value })}
            >
              {taskTypes.map((taskType) => (
                <option key={taskType.id} value={taskType.id}>
                  {taskType.label}
                </option>
              ))}
            </select>
          )}
        />

        <Field
          label="Quality requirement"
          error={errors.qualityRequirement}
          render={(controlProps) => (
            <select
              {...controlProps}
              value={line.qualityRequirement}
              onChange={(event) => onChange({ qualityRequirement: event.target.value })}
            >
              {qualityRequirements.map((requirement) => (
                <option key={requirement.id} value={requirement.id}>
                  {requirement.label}
                </option>
              ))}
            </select>
          )}
        />

        <NumberField
          label="Repeated input prefix (%)"
          field="repeatedPrefixPct"
          line={line}
          errors={errors}
          origin={origin.repeatedPrefixPct}
          onChange={onChange}
          inputMode="decimal"
          placeholder="0"
          helper="Share of input tokens identical across requests, such as a system prompt."
        />

        <NumberField
          label="Requests that can wait up to 24 hours (%)"
          field="batchEligiblePct"
          line={line}
          errors={errors}
          origin={origin.batchEligiblePct}
          onChange={onChange}
          inputMode="decimal"
          placeholder="0"
          helper="Batch-eligible share. Only requests with no real-time need."
        />
      </div>
    </fieldset>
  );
}