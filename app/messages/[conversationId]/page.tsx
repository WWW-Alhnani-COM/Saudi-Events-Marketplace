import {ChatWorkspace} from "./chat-workspace";
type Props={params:Promise<{conversationId:string}>};
export default async function ConversationPage({params}:Props){const{conversationId}=await params;return <ChatWorkspace conversationId={conversationId}/>;}
