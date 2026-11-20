import { useEffect, useRef, useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { loaderKey } from "../../hooks/useDemoQuery";
import { Modal } from "../../ui/Modal";
import { TextField } from "../../ui/TextField";
import { SelectField } from "../../ui/SelectField";
import { Button } from "../../ui/Button";
import { manilaToday } from "../members/memberValidation";
import { givingTypes, givingMethods, validateGiving, type GivingDraft, type GivingRecord, type GivingRepository } from "./types";
const resolver: Resolver<GivingDraft> = async values => {
  const errors = Object.fromEntries(Object.entries(validateGiving(values)).map(([key,message])=>[key,{type:"validate",message}]));
  return Object.keys(errors).length ? {values:{},errors} : {values,errors:{}};
};
export function GivingForm({record,repository,onSave,onClose,busy,error,saveBlocked=false,onRefresh}: {
  record?: GivingRecord; repository: GivingRepository;
  onSave: (draft: GivingDraft,id: string)=>Promise<void>;
  onClose:()=>void; busy:boolean; error:string;
  saveBlocked?:boolean; onRefresh?:()=>void;
}) {
  const [id]=useState(()=>record?.id??crypto.randomUUID());
  const [memberSearch,setMemberSearch]=useState("");
  const [memberTerm,setMemberTerm]=useState("");
  useEffect(()=>{const timer=setTimeout(()=>setMemberTerm(memberSearch),250);return ()=>clearTimeout(timer);},[memberSearch]);
  const [chosenMember,setChosenMember]=useState(record?.giverName??"Selected member");
  const {register,handleSubmit,watch,formState:{errors,isSubmitting}}=useForm<GivingDraft>({
    resolver,defaultValues:record??{date:manilaToday(),serviceId:"",memberId:"",type:"Tithe",amount:""},
  });
  const memberId=watch("memberId");
  const members=useQuery({queryKey:["giving-options",loaderKey(repository),"member",memberTerm],queryFn:()=>repository.options("member",memberTerm)});
  const lock=useRef(false);
  const pending=busy||isSubmitting;
  return <Modal open title={record?"Edit giving":"Record giving"} busy={pending} onClose={onClose}>
    <form className="member-form" noValidate onSubmit={handleSubmit(async draft=>{
      if(lock.current||saveBlocked)return;
      lock.current=true;
      try {
        // Keep a historical association on unchanged dates; linked records use the service date in SQL.
        const serviceId=record?.serviceId&&draft.date===record.date?record.serviceId:"";
        await onSave({...draft,serviceId},id);
      } finally {lock.current=false;}
    })}>
      <fieldset className="member-form-grid giving-form-grid" disabled={pending}>
        <div className="giving-form-date"><TextField label="Date" type="date" required {...register("date")} error={errors.date?.message}/></div>
        <TextField label="Find giver" type="search" value={memberSearch} onChange={event=>setMemberSearch(event.target.value)} placeholder="Search member names"/>
        <SelectField label="Giver" value={memberId ?? ""} {...register("memberId",{onChange:event=>setChosenMember(members.data?.find(m=>m.id===event.target.value)?.label??"Anonymous")})}>
          <option value="">Anonymous</option>
          {memberId&&!members.data?.some(m=>m.id===memberId)&&<option value={memberId}>{chosenMember}</option>}
          {members.data?.map(m=><option value={m.id} key={m.id}>{m.label}</option>)}
        </SelectField>
        <SelectField label="Type" required {...register("type")} error={errors.type?.message}>
          {givingTypes.map(type=><option key={type}>{type}</option>)}
        </SelectField>
        <SelectField label="Giving Method" required {...register("method")} error={errors.method?.message}>
          <option value="">Select method</option>{givingMethods.map(method=><option key={method}>{method}</option>)}
        </SelectField>
        <div className="giving-form-amount"><TextField label={"Amount (\u20b1)"} inputMode="decimal" required placeholder="0.00" {...register("amount")} error={errors.amount?.message}/></div>
      </fieldset>
      {members.isError&&<p role="alert" className="field-error">Selection options could not be loaded. <Button variant="quiet" onClick={()=>void members.refetch()}>Retry options</Button></p>}
      {members.isFetching&&<p role="status" className="field-hint">Loading options...</p>}
      {error&&<p role="alert" className="field-error">{error}</p>}
      <div className="member-form-actions"><Button variant="quiet" disabled={pending} onClick={onClose}>Cancel</Button>
        {saveBlocked&&onRefresh&&<Button variant="secondary" disabled={pending} onClick={onRefresh}>Close draft and refresh</Button>}
        <Button type="submit" loading={pending} disabled={saveBlocked}>{record?"Save giving":"Record giving"}</Button></div>
    </form>
  </Modal>;
}
