import {ConversationInbox} from "../../components/conversation-inbox";
import {ProviderStandaloneChrome} from "../provider-standalone-chrome";
export default function ProviderMessagesPage(){return <ProviderStandaloneChrome page="messages"><ConversationInbox backHref="/provider/dashboard"/></ProviderStandaloneChrome>;}
