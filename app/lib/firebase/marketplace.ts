"use client";

import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { addDoc, collection, doc, getDocs, query, serverTimestamp, where, type DocumentData } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { firebaseAuth, firestore, firebaseStorage } from "./client";

function requireFirebase() {
  if (!firebaseAuth || !firestore) throw new Error("خدمة Firebase غير مهيأة. تحقق من متغيرات البيئة.");
  return { auth: firebaseAuth, db: firestore };
}

export async function registerProvider(input: {
  displayName:string;email:string;password:string;phone:string;businessName:string;
  commercialRegisterNumber?:string;city:string;accountType:"individual"|"business";
  categories:string[];businessType:string;description:string;
  commercialDocument?:File|null;logo?:File|null;
}) {
 const {auth,db}=requireFirebase();
 const credential=await createUserWithEmailAndPassword(auth,input.email.trim(),input.password);
 const user=credential.user;
 try {
  await updateProfile(user,{displayName:input.displayName.trim()});
  let documentUrl="",logoUrl="";
  if(input.commercialDocument){
   if(!firebaseStorage)throw new Error("Firebase Storage غير مهيأ لرفع وثائق التسجيل.");
   if(input.commercialDocument.size>10*1024*1024)throw new Error("حجم الوثيقة يتجاوز 10 ميجابايت.");
   const target=ref(firebaseStorage,"provider-applications/"+user.uid+"/business-document-"+Date.now());
   await uploadBytes(target,input.commercialDocument,{contentType:input.commercialDocument.type});
   documentUrl=await getDownloadURL(target);
  }
  if(input.logo){
   if(!firebaseStorage)throw new Error("Firebase Storage غير مهيأ لرفع الشعار.");
   if(input.logo.size>5*1024*1024||!input.logo.type.startsWith("image/"))throw new Error("الشعار يجب أن يكون صورة لا تتجاوز 5 ميجابايت.");
   const target=ref(firebaseStorage,"provider-applications/"+user.uid+"/logo-"+Date.now());
   await uploadBytes(target,input.logo,{contentType:input.logo.type});
   logoUrl=await getDownloadURL(target);
  }
  const {writeBatch}=await import("firebase/firestore");const batch=writeBatch(db);
  batch.set(doc(db,"providerApplications",user.uid),{
   ownerUid:user.uid,accountType:input.accountType,businessName:input.businessName.trim(),
   commercialRegisterNumber:input.commercialRegisterNumber?.trim()||"",displayName:input.displayName.trim(),
   email:user.email,phone:input.phone.trim(),city:input.city,categories:input.categories,
   businessType:input.businessType,description:input.description.trim(),
   documentStatus:documentUrl?"uploaded":"not_uploaded",documentUrl,logoUrl,
   status:"pending",createdAt:serverTimestamp(),updatedAt:serverTimestamp()
  });
  batch.set(doc(db,"users",user.uid),{uid:user.uid,displayName:input.displayName.trim(),email:user.email,phone:input.phone.trim(),city:input.city,role:"provider_pending",active:true,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
  await batch.commit();return user;
 } catch(error){throw error;}
}

export async function createProviderService(input:{
 title:string;category:string;kind:string;city:string;description:string;
 pricingOptions:{label:string;unit:string;price:number}[];duration?:string;
 minimumQuantity?:string;maximumQuantity?:string;
}) {
 const {auth,db}=requireFirebase();const user=auth.currentUser;
 if(!user)throw new Error("يجب تسجيل الدخول أولاً.");
 const providers=await getDocs(query(collection(db,"providers"),where("ownerUid","==",user.uid)));
 if(providers.empty)throw new Error("حساب مقدم الخدمة لم يعتمد بعد.");
 const provider=providers.docs[0];const profile=provider.data();
 const slug=input.title.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu,"-").replace(/^-|-$/g,"")+"-"+Date.now().toString(36);
 return addDoc(collection(db,"services"),{
  ownerUid:user.uid,providerId:provider.id,providerName:String(profile.businessName||profile.displayName||user.displayName||"مقدم خدمة"),
  title:input.title.trim(),slug,categoryId:input.category,category:input.category,kind:input.kind,
  city:input.city,description:input.description.trim(),pricingOptions:input.pricingOptions,
  duration:input.duration||"",minimumQuantity:input.minimumQuantity?Number(input.minimumQuantity):null,
  maximumQuantity:input.maximumQuantity?Number(input.maximumQuantity):null,
  status:"pending",active:false,createdAt:serverTimestamp(),updatedAt:serverTimestamp()
 });
}

export async function getPublishedServices():Promise<DocumentData[]> {
 const {db}=requireFirebase();
 const snapshot=await getDocs(query(collection(db,"services"),where("status","==","published"),where("active","==",true)));
 return snapshot.docs.map(item=>({id:item.id,...item.data()}));
}
