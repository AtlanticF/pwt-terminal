import { i18n } from "@/i18n"
import { useState } from "react"

import { DatePicker } from "@/components/date-picker"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

import { Info } from "lucide-react"

import { todayDate } from "@/lib/datetime"
import {
  categories,
  currencies,
  exchangeRates,
  type AssetAccount,
  type LiabilityRecord,
  type Liquidity,
  type RiskLevel,
} from "@/data/types"

export type EntryType = "asset" | "liability"

interface EntryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAddAsset: (asset: AssetAccount) => void
  onEditAsset?: (asset: AssetAccount) => void
  onAddLiability: (liability: LiabilityRecord) => void
  onEditLiability?: (liability: LiabilityRecord) => void
  editingAsset?: AssetAccount
  editingLiability?: LiabilityRecord
  /** 新建时默认选中的类型 */
  defaultType?: EntryType
}

const today = todayDate

export function EntryDialog({
  open,
  onOpenChange,
  onAddAsset,
  onEditAsset,
  onAddLiability,
  onEditLiability,
  editingAsset,
  editingLiability,
  defaultType = "asset",
}: EntryDialogProps) {
  const mode: "create" | "edit" =
    editingAsset || editingLiability ? "edit" : "create"

  const [type, setType] = useState<EntryType>(defaultType)
  const [name, setName] = useState("")
  const [category, setCategory] = useState(categories[0])
  const [currency, setCurrency] = useState("CNY")
  const [amount, setAmount] = useState("")
  const [cnyValue, setCnyValue] = useState("")
  const [risk, setRisk] = useState<RiskLevel>("低")
  const [liquidity, setLiquidity] = useState<Liquidity>("高")
  const [tags, setTags] = useState("")
  const [date, setDate] = useState("")
  const [note, setNote] = useState("")
  const [submitted, setSubmitted] = useState(false)

  // 打开弹窗 / 切换编辑对象时，在渲染期间同步重置表单（官方推荐的 props 派生状态模式）
  const [prevOpenKey, setPrevOpenKey] = useState<string | undefined>(undefined)
  const [manualCny, setManualCny] = useState(false)
  const openKey = open
    ? (editingAsset?.id ?? editingLiability?.id ?? "__new__")
    : undefined
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey)
    setManualCny(false)
    if (open) {
      setSubmitted(false)
      if (editingAsset) {
        setType("asset")
        setName(editingAsset.name)
        setCategory(editingAsset.category)
        setCurrency(editingAsset.currency)
        setAmount(String(editingAsset.amount))
        setCnyValue(String(editingAsset.cnyValue))
        setRisk(editingAsset.risk)
        setLiquidity(editingAsset.liquidity)
        setTags(editingAsset.tags.join(", "))
        setDate(editingAsset.date)
        setNote(editingAsset.note)
      } else if (editingLiability) {
        setType("liability")
        setName(editingLiability.name)
        setCategory(editingLiability.category)
        setCurrency(editingLiability.currency)
        setAmount(String(editingLiability.amount))
        setCnyValue(String(editingLiability.cnyValue))
        setRisk("低")
        setLiquidity("高")
        setTags("")
        setDate(editingLiability.date)
        setNote(editingLiability.note)
      } else {
        setType(defaultType)
        setName("")
        setCategory(categories[0])
        setCurrency("CNY")
        setAmount("")
        setCnyValue("")
        setRisk("低")
        setLiquidity("高")
        setTags("")
        setDate(today())
        setNote("")
      }
    }
  }

  // 折合人民币：创建模式下按汇率自动换算；用户手动改过则以手动值为准（编辑模式始终用已存值）
  const rate = exchangeRates[currency] ?? 1
  const autoCny = Math.round((Number(amount) || 0) * rate).toString()
  const effectiveCny = mode === "create" && !manualCny ? autoCny : cnyValue

  const parsedAmount = Number(amount)
  const nameInvalid = submitted && !name.trim()
  const amountInvalid =
    type === "liability" && submitted && (!parsedAmount || parsedAmount <= 0)

  function handleSubmit() {
    setSubmitted(true)
    const amt = Number(amount)
    const cny = Number(effectiveCny || (currency === "CNY" ? amount : 0))
    if (!name.trim()) return
    if (type === "liability" && (!amt || amt <= 0)) return

    const recordDate = date || today()

    if (type === "asset") {
      const payload: AssetAccount = {
        id: editingAsset ? editingAsset.id : `ACC-${Date.now()}`,
        name: name.trim(),
        category,
        currency,
        amount: editingAsset?.amount ?? 0,
        cnyValue: editingAsset?.cnyValue ?? 0,
        risk,
        liquidity,
        tags: tags
          .split(/[,，]/)
          .map((t) => t.trim())
          .filter(Boolean),
        date: recordDate,
        note: note.trim(),
      }
      if (mode === "edit" && onEditAsset) onEditAsset(payload)
      else onAddAsset(payload)
    } else {
      const payload: LiabilityRecord = {
        id: editingLiability ? editingLiability.id : `LIA-${Date.now()}`,
        name: name.trim(),
        category,
        currency,
        amount: amt,
        cnyValue: cny,
        date: recordDate,
        note: note.trim(),
      }
      if (mode === "edit" && onEditLiability) onEditLiability(payload)
      else onAddLiability(payload)
    }
    onOpenChange(false)
  }

  const typeText = type === "asset" ? i18n.t("资产") : i18n.t("负债")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            {mode === "edit" ? i18n.tpl("编辑{0}", typeText) : i18n.tpl("录入{0}", typeText)}
          </DialogTitle>
          <DialogDescription>
            {type === "asset"
              ? i18n.t("这里只登记账户资料。资产金额来自最后一次扎账，不能在这里修改。")
              : i18n.t("负债按笔登记，保存后自动汇总到总览。")}
          </DialogDescription>
        </DialogHeader>

        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="entry-type">{i18n.t("类型")}</FieldLabel>
              <Select
                value={type}
                onValueChange={(v) => setType(v as EntryType)}
                disabled={mode === "edit"}
              >
                <SelectTrigger id="entry-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>{i18n.t("记录类型")}</SelectLabel>
                    <SelectItem value="asset">{i18n.t("资产")}</SelectItem>
                    <SelectItem value="liability">{i18n.t("负债")}</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field data-invalid={nameInvalid}>
              <FieldLabel htmlFor="entry-name">{i18n.t("名称")}</FieldLabel>
              <Input
                id="entry-name"
                placeholder={i18n.t("如：招商银行活期")}
                value={name}
                aria-invalid={nameInvalid}
                onChange={(e) => setName(e.target.value)}
              />
              {nameInvalid ? <FieldError>{i18n.t("请填写名称")}</FieldError> : null}
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="entry-category">{i18n.t("类别")}</FieldLabel>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="entry-category" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>{i18n.t("类别")}</SelectLabel>
                    {categories.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel htmlFor="entry-currency">{i18n.t("币种")}</FieldLabel>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger id="entry-currency" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>{i18n.t("币种")}</SelectLabel>
                    {currencies.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel htmlFor="entry-date">{i18n.t("日期")}</FieldLabel>
              <DatePicker id="entry-date" value={date} onChange={setDate} />
            </Field>
          </div>

          {type === "asset" ? (
            <Alert>
              <Info />
              <AlertTitle>{i18n.t("金额不可修改")}</AlertTitle>
              <AlertDescription>
                {i18n.t("账户上的资产金额是最后一次扎账的快照。要更新余额，请到「月度扎账」登记；期间的转入转出请用「记一笔」。")}</AlertDescription>
            </Alert>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={amountInvalid}>
                <FieldLabel htmlFor="entry-amount">{i18n.t("金额（原币种）")}</FieldLabel>
                <Input
                  id="entry-amount"
                  type="number"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={amount}
                  aria-invalid={amountInvalid}
                  onChange={(e) => setAmount(e.target.value)}
                  className="tabular-nums"
                />
                {amountInvalid ? <FieldError>{i18n.t("金额需大于 0")}</FieldError> : null}
              </Field>

              <Field>
                <FieldLabel htmlFor="entry-cny">{i18n.t("折合人民币")}</FieldLabel>
                <Input
                  id="entry-cny"
                  type="number"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={effectiveCny}
                  onChange={(e) => {
                    setManualCny(true)
                    setCnyValue(e.target.value)
                  }}
                  className="tabular-nums"
                />
                <FieldDescription>
                  {i18n.t("当前汇率：1")} {currency} ≈{rate.toLocaleString("zh-CN")} CNY
                  {currency === "CNY" ? i18n.t("（已锁定）") : ""}
                </FieldDescription>
              </Field>
            </div>
          )}

          {type === "asset" ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="entry-risk">{i18n.t("风险")}</FieldLabel>
                <Select
                  value={risk}
                  onValueChange={(v) => setRisk(v as RiskLevel)}
                >
                  <SelectTrigger id="entry-risk" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectLabel>{i18n.t("风险等级")}</SelectLabel>
                      <SelectItem value={i18n.t("低")}>{i18n.t("低")}</SelectItem>
                      <SelectItem value={i18n.t("中")}>{i18n.t("中")}</SelectItem>
                      <SelectItem value={i18n.t("高")}>{i18n.t("高")}</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="entry-liquidity">{i18n.t("流动性")}</FieldLabel>
                <Select
                  value={liquidity}
                  onValueChange={(v) => setLiquidity(v as Liquidity)}
                >
                  <SelectTrigger id="entry-liquidity" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectLabel>{i18n.t("流动性")}</SelectLabel>
                      <SelectItem value={i18n.t("高")}>{i18n.t("高")}</SelectItem>
                      <SelectItem value={i18n.t("中")}>{i18n.t("中")}</SelectItem>
                      <SelectItem value={i18n.t("低")}>{i18n.t("低")}</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="entry-tags">{i18n.t("标签")}</FieldLabel>
                <Input
                  id="entry-tags"
                  placeholder={i18n.t("如：定投, 应急金")}
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                />
                <FieldDescription>{i18n.t("用逗号分隔")}</FieldDescription>
              </Field>
            </div>
          ) : null}

          <Field>
            <FieldLabel htmlFor="entry-note">{i18n.t("备注")}</FieldLabel>
            <Input
              id="entry-note"
              placeholder={i18n.t("补充说明（可选）")}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
        </FieldGroup>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {i18n.t("取消")}</Button>
          <Button onClick={handleSubmit}>
            {mode === "edit" ? i18n.t("保存修改") : i18n.t("保存")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
