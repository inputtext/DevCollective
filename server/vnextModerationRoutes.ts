import type { Express, NextFunction, Request, Response } from 'express';
import { supabaseAdmin } from './supabase';

type Middleware=(req:Request,res:Response,next:NextFunction)=>void;
export function registerVNextModerationRoutes(app:Express,requireAuth:Middleware,requirePlatformAuth:Middleware,requireAdmin:Middleware) {
  const id=(req:Request)=>String((req as Request & {authUserId?:string}).authUserId || '');
  const db=()=>{if(!supabaseAdmin)throw new Error('Database not configured');return supabaseAdmin;};
  const fail=(res:Response,err:unknown)=>{
    const text=err instanceof Error?err.message:String(err);
    return res.status(/does not exist|schema cache/i.test(text)?503:500)
      .json({error:/does not exist|schema cache/i.test(text)?'Moderation migration has not been applied yet.':'Moderation request could not be completed.'});
  };
  // Public-post reporting only. Reports cannot target private messages.
  app.post('/api/vnext/reports',requireAuth,requirePlatformAuth,async(req,res)=>{
    const kind=req.body?.targetType, targetId=req.body?.targetId,reason=req.body?.reason;
    const details=typeof req.body?.details==='string'?req.body.details.trim():'';
    if(!['post','comment'].includes(kind)||typeof targetId!=='string'||
      !/^[a-zA-Z0-9_-]{8,100}$/.test(targetId)||
      !['spam','harassment','unsafe','misinformation','other'].includes(reason)||
      details.length>1000) return res.status(400).json({error:'Valid public content and reason required.'});
    try {
      const table=kind==='post'?'devcollective_posts':'devcollective_post_comments';
      const {data:target,error:targetError}=await db().from(table).select('id').eq('id',targetId).maybeSingle();
      if(targetError)throw targetError;
      if(!target)return res.status(404).json({error:'Public content not found.'});
      const {data,error}=await db().from('dc_content_reports')
        .insert({reporter_user_id:id(req),target_type:kind,target_id:targetId,reason,details})
        .select('id,status').single();
      if(error){
        if(error.code==='23505')return res.status(409).json({error:'You have already submitted this report.'});
        throw error;
      }
      return res.status(201).json({report:data});
    }catch(e){return fail(res,e);}
  });
  app.get('/api/vnext/moderation/reports',requireAuth,requireAdmin,async(_req,res)=>{
    try{
      const {data,error}=await db().from('dc_content_reports')
        .select('id,target_type,target_id,reason,details,status,created_at')
        .eq('status','open').order('created_at',{ascending:true}).limit(100);
      if(error)throw error;
      return res.json({reports:data || []});
    }catch(e){return fail(res,e);}
  });
  app.post('/api/vnext/moderation/reports/:id/triage',requireAuth,requireAdmin,async(req,res)=>{
    const reportId=String(req.params.id || ''), action=req.body?.action;
    const justification=typeof req.body?.justification==='string'?req.body.justification.trim():'';
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(reportId)||
      !['dismissed','escalated'].includes(action)||justification.length<5||justification.length>1000)
      return res.status(400).json({error:'Valid report, action and reasoned decision required.'});
    try{
      const {data,error}=await db().rpc('dc_triage_content_report',{
        p_report_id:reportId,p_admin_id:id(req),p_action:action,p_justification:justification
      });
      if(error)throw error;
      return res.json({triage:data});
    }catch(e){return fail(res,e);}
  });
}
