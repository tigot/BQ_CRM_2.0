# WhatsApp Web.js — Detailed API Reference

Comprehensive guide to whatsapp-web.js library organized by functional area.

## Table of Contents

- [Client Configuration](#client-configuration)
- [Authentication](#authentication)
- [Messaging](#messaging)
- [Media Handling](#media-handling)
- [Chat Management](#chat-management)
- [Group Operations](#group-operations)
- [Channel Operations](#channel-operations)
- [Contact Management](#contact-management)
- [Events Reference](#events-reference)
- [Labels & Business Features](#labels--business-features)
- [Orders & Payments](#orders--payments)
- [Status & Broadcasts](#status--broadcasts)
- [Advanced Patterns](#advanced-patterns)

## Client Configuration

### ClientOptions

```ts
interface ClientOptions {
    authStrategy?: AuthStrategy;           // NoAuth | LocalAuth | RemoteAuth
    puppeteer?: PuppeteerLaunchOptions;    // Puppeteer launch/connect options
    authTimeoutMs?: number;                // Auth selector timeout (default: 0)
    qrMaxRetries?: number;                 // QR refresh attempts (default: 0 = disabled)
    takeoverOnConflict?: boolean;          // Take over if another session detected (default: false)
    takeoverTimeoutMs?: number;            // Wait time before takeover (default: 0)
    userAgent?: string;                    // Browser user agent
    ffmpegPath?: string;                   // ffmpeg binary path (default: 'ffmpeg')
    bypassCSP?: boolean;                   // Bypass Content-Security-Policy (default: false)
    deviceName?: string;                   // Custom linked device name
    browserName?: string;                  // 'Chrome'|'Firefox'|'IE'|'Opera'|'Safari'|'Edge'
    proxyAuthentication?: { username: string, password: string };
    webVersion?: string;                   // WhatsApp Web version override
    webVersionCache?: WebCacheOptions;     // { type: 'local'|'remote'|'none', ... }
    pairWithPhoneNumber?: {                // Phone number pairing (instead of QR)
        phoneNumber: string;               // Format: <COUNTRY_CODE><NUMBER> no symbols
        showNotification?: boolean;        // default: true
        intervalMs?: number;               // Pairing code refresh interval (default: 180000)
    };
}
```

### ClientInfo

Access via `client.info`:

```ts
interface ClientInfo {
    wid: ContactId;       // Current user ID
    platform: string;     // Phone platform
    pushname: string;     // Push notification name
    getBatteryStatus(): Promise<BatteryInfo>;  // deprecated
}
```

## Authentication

### Auth Strategies

```js
// No persistence - QR scan every time
const { NoAuth } = require('whatsapp-web.js');
new NoAuth()

// Local filesystem persistence
const { LocalAuth } = require('whatsapp-web.js');
new LocalAuth({ clientId: 'bot1', dataPath: './sessions' })

// Remote store persistence (requires archiver, fs-extra, unzipper packages)
const { RemoteAuth } = require('whatsapp-web.js');
new RemoteAuth({
    store: myStore,            // implements Store interface
    clientId: 'bot1',
    backupSyncIntervalMs: 60000
})
```

Store interface must implement:

```ts
interface Store {
    sessionExists({ session: string }): Promise<boolean>;
    save({ session: string }): Promise<void>;
    extract({ session: string, path: string }): Promise<void>;
    delete({ session: string }): Promise<void>;
}
```

### Authentication Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `initialize()` | `Promise<void>` | Start client (non-blocking, listen for `ready`) |
| `logout()` | `Promise<void>` | Log out and close session |
| `destroy()` | `Promise<void>` | Close browser and clean up |
| `requestPairingCode(phone, showNotif?, interval?)` | `Promise<string>` | Request pairing code |

## Messaging

### Sending Messages

| Method | Returns | Description |
|--------|---------|-------------|
| `sendMessage(chatId, content, options?)` | `Promise<Message>` | Send message. Content: string, MessageMedia, Location, Poll, Contact, List, Buttons, ScheduledEvent |
| `searchMessages(query, options?)` | `Promise<Message[]>` | Search messages. Options: `{ chatId?, page?, limit? }` |
| `getPinnedMessages(chatId)` | `Promise<Message[]>` | Get pinned messages in chat |
| `getMessageById(messageId)` | `Promise<Message>` | Get message by serialized ID |

### MessageSendOptions

```ts
interface MessageSendOptions {
    linkPreview?: boolean;          // Show link preview
    sendAudioAsVoice?: boolean;     // Send audio as voice note
    sendVideoAsGif?: boolean;       // Send video as GIF
    sendMediaAsSticker?: boolean;   // Send media as sticker
    sendMediaAsDocument?: boolean;  // Send media as document
    sendMediaAsHd?: boolean;        // Send as HD quality
    isViewOnce?: boolean;           // View once message
    parseVCards?: boolean;          // Auto-parse vCards
    caption?: string;               // Media caption
    quotedMessageId?: string;       // Reply to message ID
    mentions?: string[];            // User IDs to mention
    groupMentions?: Array<{ subject: string, id: string }>;
    sendSeen?: boolean;             // Mark as seen
    media?: MessageMedia;           // Attached media
    stickerName?: string;           // Sticker name
    stickerAuthor?: string;         // Sticker author
    stickerCategories?: string[];   // Sticker categories
    ignoreQuoteErrors?: boolean;    // default: true
    waitUntilMsgSent?: boolean;     // Wait for send result (default: false)
}
```

### Message Properties

```ts
interface Message {
    id: MessageId;              // { fromMe, remote, id, _serialized }
    body: string;               // Message text content
    type: MessageTypes;         // 'chat', 'image', 'video', 'audio', etc.
    from: string;               // Sender chat ID
    to: string;                 // Recipient chat ID
    author?: string;            // Sender in group messages
    fromMe: boolean;            // Sent by current user
    timestamp: number;          // Unix timestamp
    ack: MessageAck;            // Delivery status (-1 to 4)
    hasMedia: boolean;          // Has downloadable media
    hasQuotedMsg: boolean;      // Is a reply
    hasReaction: boolean;       // Has reactions
    isForwarded: boolean;       // Was forwarded
    forwardingScore: number;    // Forward count (max 127)
    isStarred: boolean;         // Is starred
    broadcast: boolean;         // Is broadcast message
    isStatus: boolean;          // Is status update
    isGif: boolean;             // Is GIF
    isEphemeral: boolean;       // Disappearing message
    deviceType: string;         // Device that sent it
    duration: string;           // Duration in seconds (audio/video)
    location: Location;         // Location data (if type='location')
    vCards: string[];           // vCard data (if type='vcard')
    mentionedIds: string[];     // Mentioned user IDs
    groupMentions: Array<{ groupSubject: string, groupJid: string }>;
    links: Array<{ link: string, isSuspicious: boolean }>;
    mediaKey?: string;          // Sticker/media key
    inviteV4?: InviteV4Data;    // Group invite data
    rawData: object;
}
```

### Message Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `reply(content, chatId?, options?)` | `Promise<Message>` | Reply to message. If chatId specified, sends to that chat |
| `react(reaction)` | `Promise<void>` | React with emoji. Pass empty string to remove |
| `forward(chat)` | `Promise<void>` | Forward to chat (Chat object or chat ID string) |
| `downloadMedia()` | `Promise<MessageMedia>` | Download attached media |
| `delete(everyone?, clearMedia?)` | `Promise<void>` | Delete message. `everyone=true` deletes for all |
| `edit(content, options?)` | `Promise<Message\|null>` | Edit message content |
| `pin(duration)` | `Promise<boolean>` | Pin message for duration in seconds (86400\|604800\|2592000) |
| `unpin()` | `Promise<boolean>` | Unpin message |
| `star()` | `Promise<void>` | Star message |
| `unstar()` | `Promise<void>` | Unstar message |
| `getChat()` | `Promise<Chat>` | Get chat this message belongs to |
| `getContact()` | `Promise<Contact>` | Get sender contact |
| `getMentions()` | `Promise<Contact[]>` | Get mentioned contacts |
| `getGroupMentions()` | `Promise<GroupChat[]>` | Get mentioned groups |
| `getQuotedMessage()` | `Promise<Message>` | Get the message this replies to |
| `getInfo()` | `Promise<MessageInfo\|null>` | Get delivery/read info |
| `getReactions()` | `Promise<ReactionList[]>` | Get all reactions |
| `reload()` | `Promise<Message>` | Reload message data from WhatsApp |

### MessageTypes Enum

`TEXT='chat'`, `AUDIO='audio'`, `VOICE='ptt'`, `IMAGE='image'`, `VIDEO='video'`, `DOCUMENT='document'`, `STICKER='sticker'`, `LOCATION='location'`, `CONTACT_CARD='vcard'`, `CONTACT_CARD_MULTI='multi_vcard'`, `REVOKED='revoked'`, `ORDER='order'`, `PRODUCT='product'`, `PAYMENT='payment'`, `GROUP_INVITE='groups_v4_invite'`, `LIST='list'`, `LIST_RESPONSE='list_response'`, `BUTTONS_RESPONSE='buttons_response'`, `POLL_CREATION='poll_creation'`, `REACTION='reaction'`, `SCHEDULED_EVENT_CREATION='scheduled_event_creation'`, `UNKNOWN='unknown'`

### MessageAck Enum

`ACK_ERROR=-1`, `ACK_PENDING=0`, `ACK_SERVER=1`, `ACK_DEVICE=2`, `ACK_READ=3`, `ACK_PLAYED=4`

## Media Handling

### MessageMedia Class

```ts
class MessageMedia {
    mimetype: string;           // MIME type (e.g., 'image/png')
    data: string;               // Base64-encoded file data
    filename?: string | null;   // File name
    filesize?: number | null;   // File size in bytes

    constructor(mimetype: string, data: string, filename?: string, filesize?: number)

    // Create from local file
    static fromFilePath(filePath: string): MessageMedia

    // Create from URL (async)
    static fromUrl(url: string, options?: {
        client?: Client,
        filename?: string,
        unsafeMime?: boolean,
        reqOptions?: RequestInit
    }): Promise<MessageMedia>
}
```

### Media Patterns

```js
// Send image with caption
const img = MessageMedia.fromFilePath('./photo.jpg');
await client.sendMessage(chatId, img, { caption: 'Photo!' });

// Send document
const doc = MessageMedia.fromFilePath('./report.pdf');
await client.sendMessage(chatId, doc, { sendMediaAsDocument: true });

// Send voice note
const audio = MessageMedia.fromFilePath('./voice.ogg');
await client.sendMessage(chatId, audio, { sendAudioAsVoice: true });

// Send sticker from image (requires ffmpeg)
const img = await MessageMedia.fromUrl('https://example.com/sticker.png');
await client.sendMessage(chatId, img, {
    sendMediaAsSticker: true,
    stickerName: 'MyStickerName',
    stickerAuthor: 'BotName'
});

// Forward received media
if (msg.hasMedia) {
    const media = await msg.downloadMedia();
    await client.sendMessage(otherChatId, media);
}

// Send HD quality media
const media = MessageMedia.fromFilePath('./hires.jpg');
await client.sendMessage(chatId, media, { sendMediaAsHd: true });

// Send view-once media
const media = MessageMedia.fromFilePath('./private.jpg');
await client.sendMessage(chatId, media, { isViewOnce: true });
```

### Poll Class

```ts
class Poll {
    pollName: string;
    pollOptions: Array<{ name: string, localId: number }>;
    options: PollSendOptions;

    constructor(
        pollName: string,
        pollOptions: string[],          // Array of option strings
        options?: {
            allowMultipleAnswers?: boolean,  // default: false
            messageSecret?: number[]         // 32-element array, can be used as poll ID
        }
    )
}
```

Poll voting and results:

```js
// Create and send poll
const poll = new Poll('Favorite color?', ['Red', 'Blue', 'Green']);
await client.sendMessage(chatId, poll);

// Vote on poll (as user)
await msg.vote([0, 2]);  // Vote for options at index 0 and 2

// Get poll votes
const votes = await client.getPollVotes(msg.id._serialized);
// or
const votes = await msg.getPollVotes();
```

### Location Class

```ts
class Location {
    latitude: string;
    longitude: string;
    name?: string;
    address?: string;
    url?: string;
    description?: string;

    constructor(
        latitude: number,
        longitude: number,
        options?: {
            name?: string,
            address?: string,
            url?: string
        }
    )
}
```

### ScheduledEvent Class

```ts
class ScheduledEvent {
    name: string;
    startTimeTs: number;
    eventSendOptions: { description?, endTimeTs?, location?, callType?, isEventCanceled?, messageSecret? };

    constructor(
        name: string,
        startTime: Date,
        options?: {
            description?: string,
            endTime?: Date,
            location?: string,
            callType?: string,        // 'video' | 'voice' | 'none'
            isEventCanceled?: boolean, // default: false
            messageSecret?: number[]   // 32-element array
        }
    )
}
```

Event handling:

```js
// Send scheduled event
const event = new ScheduledEvent('Team Meeting', new Date('2024-12-25T10:00:00'), {
    description: 'Weekly sync',
    endTime: new Date('2024-12-25T11:00:00'),
    callType: 'video'
});
await client.sendMessage(chatId, event);

// Respond to event invitation
await client.sendResponseToScheduledEvent(1, eventMsgId);  // 0=none, 1=going, 2=not going, 3=maybe

// Edit scheduled event
await msg.editScheduledEvent({ name: 'Updated Name', isEventCanceled: true });
```

### Sending vCards

```js
// Send contact card by passing Contact object
const contact = await client.getContactById('5511999999999@c.us');
await client.sendMessage(chatId, contact);

// Send raw vCard string
const vCard = 'BEGIN:VCARD\nVERSION:3.0\nFN:John\nTEL;type=CELL:+15551234567\nEND:VCARD';
await client.sendMessage(chatId, vCard);
```

## Chat Management

### Chat Properties

```ts
interface Chat {
    id: ChatId;              // { server, user, _serialized }
    name: string;            // Chat title / contact name
    isGroup: boolean;        // Is a group chat
    isReadOnly: boolean;     // Read-only chat
    isMuted: boolean;        // Is muted
    muteExpiration: number;  // Mute expiry timestamp
    archived: boolean;       // Is archived
    pinned: boolean;         // Is pinned
    isLocked: boolean;       // Is locked
    unreadCount: number;     // Unread messages
    timestamp: number;       // Last activity timestamp
    lastMessage: Message;    // Last message
}
```

### Chat Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `sendMessage(content, options?)` | `Promise<Message>` | Send message to this chat |
| `fetchMessages(options)` | `Promise<Message[]>` | Load messages. Options: `{ limit?: number, fromMe?: boolean }` |
| `sendSeen()` | `Promise<boolean>` | Mark as read |
| `sendStateTyping()` | `Promise<void>` | Show typing indicator (25s) |
| `sendStateRecording()` | `Promise<void>` | Show recording indicator (25s) |
| `clearState()` | `Promise<boolean>` | Stop typing/recording |
| `archive()` | `Promise<void>` | Archive chat |
| `unarchive()` | `Promise<void>` | Unarchive chat |
| `pin()` | `Promise<boolean>` | Pin chat |
| `unpin()` | `Promise<boolean>` | Unpin chat |
| `mute(unmuteDate?)` | `Promise<{isMuted, muteExpiration}>` | Mute (forever if no date) |
| `unmute()` | `Promise<{isMuted, muteExpiration}>` | Unmute |
| `markUnread()` | `Promise<void>` | Mark as unread |
| `delete()` | `Promise<boolean>` | Delete chat |
| `clearMessages()` | `Promise<boolean>` | Clear all messages |
| `getContact()` | `Promise<Contact>` | Get associated contact |
| `getLabels()` | `Promise<Label[]>` | Get labels on this chat |
| `changeLabels(labelIds)` | `Promise<void>` | Set labels (array of label IDs) |
| `getPinnedMessages()` | `Promise<Message[]>` | Get pinned messages |
| `syncHistory()` | `Promise<boolean>` | Sync historical messages |

### Client Chat Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `getChats()` | `Promise<Chat[]>` | Get all chats |
| `getChatById(chatId)` | `Promise<Chat>` | Get chat by ID |
| `archiveChat(chatId)` | `Promise<boolean>` | Archive chat |
| `unarchiveChat(chatId)` | `Promise<boolean>` | Unarchive chat |
| `pinChat(chatId)` | `Promise<boolean>` | Pin chat |
| `unpinChat(chatId)` | `Promise<boolean>` | Unpin chat |
| `muteChat(chatId, unmuteDate?)` | `Promise<{isMuted, muteExpiration}>` | Mute chat (forever if no date) |
| `unmuteChat(chatId)` | `Promise<{isMuted, muteExpiration}>` | Unmute chat |
| `sendSeen(chatId)` | `Promise<boolean>` | Mark chat as seen |
| `markChatUnread(chatId)` | `Promise<void>` | Mark chat as unread |
| `syncHistory(chatId)` | `Promise<boolean>` | Sync historical messages |

## Group Operations

### GroupChat Properties

Extends Chat with:

```ts
interface GroupChat extends Chat {
    owner: ContactId;                    // Group creator
    createdAt: Date;                     // Creation date
    description: string;                 // Group description
    participants: GroupParticipant[];     // Member list
}

type GroupParticipant = {
    id: ContactId;
    isAdmin: boolean;
    isSuperAdmin: boolean;
}
```

### GroupChat Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `addParticipants(ids, options?)` | `Promise<AddParticipantsResult>` | Add members |
| `removeParticipants(ids)` | `Promise<{status}>` | Remove members |
| `promoteParticipants(ids)` | `Promise<{status}>` | Make admins |
| `demoteParticipants(ids)` | `Promise<{status}>` | Remove admin role |
| `setSubject(subject)` | `Promise<boolean>` | Change group name |
| `setDescription(description)` | `Promise<boolean>` | Change group description |
| `setAddMembersAdminsOnly(adminsOnly?)` | `Promise<boolean>` | Restrict who can add members |
| `setMessagesAdminsOnly(adminsOnly?)` | `Promise<boolean>` | Restrict who can send messages |
| `setInfoAdminsOnly(adminsOnly?)` | `Promise<boolean>` | Restrict who can edit group info |
| `setPicture(media)` | `Promise<boolean>` | Set group picture |
| `deletePicture()` | `Promise<boolean>` | Remove group picture |
| `getInviteCode()` | `Promise<string>` | Get invite link code |
| `revokeInvite()` | `Promise<void>` | Revoke and regenerate invite code |
| `leave()` | `Promise<void>` | Leave the group |
| `getGroupMembershipRequests()` | `Promise<GroupMembershipRequest[]>` | Get pending join requests |
| `approveGroupMembershipRequests(options)` | `Promise<MembershipRequestActionResult[]>` | Approve requests |
| `rejectGroupMembershipRequests(options)` | `Promise<MembershipRequestActionResult[]>` | Reject requests |

### Client Group Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `createGroup(title, participants?, options?)` | `Promise<CreateGroupResult\|string>` | Create a group |
| `getInviteInfo(inviteCode)` | `Promise<object>` | Get group info from invite code |
| `acceptInvite(inviteCode)` | `Promise<string>` | Join group via invite code |
| `acceptGroupV4Invite(inviteV4)` | `Promise<{status}>` | Accept private group invite |
| `getGroupMembershipRequests(groupId)` | `Promise<GroupMembershipRequest[]>` | Get pending requests |
| `approveGroupMembershipRequests(groupId, options)` | `Promise<MembershipRequestActionResult[]>` | Approve join requests |
| `rejectGroupMembershipRequests(groupId, options)` | `Promise<MembershipRequestActionResult[]>` | Reject join requests |

### CreateGroupOptions

```ts
interface CreateGroupOptions {
    messageTimer?: number;         // Disappearing messages timer (seconds, default: 0)
    parentGroupId?: string;        // Link to community group
    autoSendInviteV4?: boolean;    // Auto-send private invites (default: true)
    comment?: string;              // Invite comment (default: '')
    memberAddMode?: boolean;       // Only admins can add (default: false)
    membershipApprovalMode?: boolean; // Require admin approval (default: false)
    isRestrict?: boolean;          // Only admins edit info (default: true)
    isAnnounce?: boolean;          // Only admins send messages (default: false)
}
```

### AddParticipants Options & Result

```ts
interface AddParticipantsOptions {
    sleep?: number[] | number;      // Delay between adds (default: [250, 500] ms)
    autoSendInviteV4?: boolean;     // Auto-send private invite (default: true)
    comment?: string;               // Comment on invite (default: '')
}

// Result per participant:
// code 200 = added successfully
// code 403 = needs private invite (isInviteV4Sent indicates if sent)
// code 404 = not registered on WhatsApp
```

### Group Management Examples

```js
// Create group
const result = await client.createGroup('My Group', ['5511999999999@c.us'], {
    messageTimer: 86400,  // 24h disappearing messages
    isAnnounce: false,    // Anyone can send
    isRestrict: true      // Only admins edit info
});

// Get group
const chat = await client.getChatById('120363XXX@g.us');

// Add members with options
const result = await chat.addParticipants(
    ['5511999999999@c.us', '5511888888888@c.us'],
    { sleep: 1000, comment: 'Welcome!' }
);

// Remove members
await chat.removeParticipants(['5511999999999@c.us']);

// Promote to admin
await chat.promoteParticipants(['5511999999999@c.us']);

// Change settings
await chat.setSubject('New Group Name');
await chat.setDescription('New description');
await chat.setMessagesAdminsOnly(true);
await chat.setAddMembersAdminsOnly(true);

// Get and share invite link
const code = await chat.getInviteCode();
const link = `https://chat.whatsapp.com/${code}`;
await chat.sendMessage(`Join us: ${link}`);

// Revoke invite link
await chat.revokeInvite();

// Handle join requests
const requests = await chat.getGroupMembershipRequests();
await chat.approveGroupMembershipRequests({ 
    requesterIds: [requests[0].id._serialized] 
});
```

### GroupNotification

Received via `group_join`, `group_leave`, `group_update`, `group_admin_changed`, `group_membership_request` events:

```ts
interface GroupNotification {
    id: object;
    author: string;            // Who triggered the notification
    body: string;              // Extra content
    chatId: string;            // Group ID
    recipientIds: string[];    // Affected user IDs
    timestamp: number;
    type: GroupNotificationTypes;  // 'add'|'invite'|'remove'|'leave'|'promote'|'demote'|etc.

    getChat(): Promise<Chat>;
    getContact(): Promise<Contact>;
    getRecipients(): Promise<Contact[]>;
    reply(content, options?): Promise<Message>;
}
```

GroupNotificationTypes: `ADD`, `INVITE`, `REMOVE`, `LEAVE`, `PROMOTE`, `DEMOTE`, `SUBJECT`, `DESCRIPTION`, `PICTURE`, `ANNOUNCE`, `RESTRICT`

## Channel Operations

### Channel Properties

```ts
interface Channel {
    id: { server: string, user: string, _serialized: string };
    name: string;
    description: string;
    isChannel: boolean;        // true
    isGroup: boolean;          // false
    isReadOnly: boolean;
    unreadCount: number;
    timestamp: number;
    isMuted: boolean;
    muteExpiration: number;
    lastMessage: Message | undefined;
}
```

### Channel Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `sendMessage(content, options?)` | `Promise<Message>` | Send to channel (owner/admin only) |
| `fetchMessages(options)` | `Promise<Message[]>` | Load channel messages |
| `sendSeen()` | `Promise<boolean>` | Mark as seen |
| `setSubject(newSubject)` | `Promise<boolean>` | Update channel name |
| `setDescription(newDescription)` | `Promise<boolean>` | Update description |
| `setProfilePicture(media)` | `Promise<boolean>` | Update channel picture |
| `setReactionSetting(code)` | `Promise<boolean>` | Set reactions: 0=none, 1=basic, 2=all |
| `mute()` | `Promise<boolean>` | Mute channel |
| `unmute()` | `Promise<boolean>` | Unmute channel |
| `getSubscribers(limit?)` | `Promise<{contact, role}[]>` | Get subscribers (contacts only) |
| `sendChannelAdminInvite(chatId, options?)` | `Promise<boolean>` | Invite user as admin |
| `acceptChannelAdminInvite()` | `Promise<boolean>` | Accept admin invite |
| `revokeChannelAdminInvite(userId)` | `Promise<boolean>` | Revoke admin invite |
| `demoteChannelAdmin(userId)` | `Promise<boolean>` | Demote admin |
| `transferChannelOwnership(newOwnerId, options?)` | `Promise<boolean>` | Transfer ownership |
| `deleteChannel()` | `Promise<boolean>` | Delete channel |

### Client Channel Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `getChannels()` | `Promise<Channel[]>` | Get all channels |
| `getChannelByInviteCode(inviteCode)` | `Promise<Channel>` | Get channel by invite code |
| `createChannel(title, options?)` | `Promise<CreateChannelResult\|string>` | Create a channel |
| `deleteChannel(channelId)` | `Promise<boolean>` | Delete a channel you own |
| `subscribeToChannel(channelId)` | `Promise<boolean>` | Subscribe to channel |
| `unsubscribeFromChannel(channelId, options?)` | `Promise<boolean>` | Unsubscribe from channel |
| `searchChannels(options)` | `Promise<Channel[]>` | Search for channels |
| `sendChannelAdminInvite(chatId, channelId, options?)` | `Promise<boolean>` | Send admin invite |
| `acceptChannelAdminInvite(channelId)` | `Promise<boolean>` | Accept admin invite |
| `revokeChannelAdminInvite(channelId, userId)` | `Promise<boolean>` | Revoke admin invite |
| `demoteChannelAdmin(channelId, userId)` | `Promise<boolean>` | Demote channel admin |
| `transferChannelOwnership(channelId, newOwnerId, options?)` | `Promise<boolean>` | Transfer ownership |

### CreateChannelOptions

```ts
interface CreateChannelOptions {
    description?: string;
    picture?: MessageMedia;
}

interface CreateChannelResult {
    title: string;
    nid: ChatId;
    inviteLink: string;      // https://whatsapp.com/channel/...
    createdAtTs: number;
}
```

### SearchChannelsOptions

```ts
interface SearchChannelsOptions {
    searchText?: string;
    countryCodes?: string[];
    skipSubscribedNewsletters?: boolean;
    view?: number;
    limit?: number;
}
```

## Contact Management

### Contact Properties

```ts
interface Contact {
    id: ContactId;           // { server, user, _serialized }
    number: string;          // Phone number
    name?: string;           // Name as saved by current user
    pushname: string;        // Name configured by contact
    shortName?: string;      // Shortened name
    isBusiness: boolean;
    isEnterprise: boolean;
    isGroup: boolean;
    isUser: boolean;
    isMe: boolean;
    isMyContact: boolean;    // Saved in addressbook
    isWAContact: boolean;    // Registered on WhatsApp
    isBlocked: boolean;
    statusMute: boolean;
    type: string;
    labels?: string[];
    sectionHeader: string;
}
```

### Contact Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `getChat()` | `Promise<Chat>` | Get chat for this contact (null if current user) |
| `getProfilePicUrl()` | `Promise<string>` | Get profile picture URL |
| `getAbout()` | `Promise<string\|null>` | Get "about" status text |
| `getCommonGroups()` | `Promise<ChatId[]>` | Get groups in common |
| `getBroadcast()` | `Promise<Broadcast>` | Get status broadcast |
| `getCountryCode()` | `Promise<string>` | Get country code |
| `getFormattedNumber()` | `Promise<string>` | Get formatted phone number |
| `block()` | `Promise<boolean>` | Block contact |
| `unblock()` | `Promise<boolean>` | Unblock contact |

### Client Contact Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `getContacts()` | `Promise<Contact[]>` | Get all contacts |
| `getContactById(contactId)` | `Promise<Contact>` | Get contact by ID |
| `getBlockedContacts()` | `Promise<Contact[]>` | Get blocked contacts |
| `isRegisteredUser(contactId)` | `Promise<boolean>` | Check if number is on WhatsApp |
| `getNumberId(number)` | `Promise<ContactId\|null>` | Get registered WhatsApp ID for number |
| `getProfilePicUrl(contactId)` | `Promise<string>` | Get profile picture URL |
| `getCommonGroups(contactId)` | `Promise<ChatId[]>` | Get common groups with contact |
| `getCountryCode(number)` | `Promise<string>` | Get country code from ID |
| `getFormattedNumber(number)` | `Promise<string>` | Get formatted phone number |
| `getContactDeviceCount(userId)` | `Promise<number>` | Get number of linked devices |
| `getContactLidAndPhone(userIds)` | `Promise<{lid, pn}[]>` | Get contact LID and phone |
| `saveOrEditAddressbookContact(phone, first, last, sync?)` | `Promise<void>` | Save/edit contact |
| `deleteAddressbookContact(phone)` | `Promise<void>` | Delete contact from addressbook |

### BusinessContact

Extends Contact with business profile:

```ts
interface BusinessContact extends Contact {
    businessProfile: {
        id: ContactId;
        tag: string;
        description: string;
        categories: Array<{ id: string, localized_display_name: string }>;
        profileOptions: {
            commerceExperience: string;
            cartEnabled: boolean;
        };
        email: string;
        website: string[];
        latitude: number;
        longitude: number;
        businessHours: {
            config: { sun, mon, tue, wed, thu, fri: { mode: string, hours: number[] } };
            timezone: string;
        };
        address: string;
        fbPage: object;
        ifProfileLinked: boolean;
        coverPhoto: any;
    };
}
```

## Events Reference

### Core Events

| Event | Args | Description |
|-------|------|-------------|
| `qr` | `(qr)` | QR code string for authentication |
| `code` | `(code)` | Pairing code for phone auth |
| `authenticated` | `()` | Auth successful |
| `auth_failure` | `(msg)` | Auth failed |
| `ready` | `()` | Client ready to use |
| `disconnected` | `(reason)` | Client disconnected |
| `change_state` | `(state)` | Connection state changed |
| `loading_screen` | `(percent, msg)` | Loading progress |

### Message Events

| Event | Args | Description |
|-------|------|-------------|
| `message` | `(msg)` | Incoming message only |
| `message_create` | `(msg)` | Any message (including own) |
| `message_ack` | `(msg, ack)` | Delivery status: -1=error, 0=pending, 1=server, 2=device, 3=read, 4=played |
| `message_revoke_everyone` | `(msg, revokedMsg?)` | Deleted for everyone |
| `message_revoke_me` | `(msg)` | Deleted for you |
| `message_reaction` | `(reaction)` | Reaction event |
| `message_edit` | `(msg, newBody, prevBody)` | Message edited |

### Group Events

| Event | Args | Description |
|-------|------|-------------|
| `group_join` | `(notification)` | User joined group |
| `group_leave` | `(notification)` | User left group |
| `group_update` | `(notification)` | Group info updated |
| `group_admin_changed` | `(notification)` | Admin change |
| `group_membership_request` | `(notification)` | Join request |

### Other Events

| Event | Args | Description |
|-------|------|-------------|
| `vote_update` | `(vote)` | Poll vote cast |
| `call` | `(call)` | Incoming call (`call.reject()` to reject) |
| `contact_changed` | `(msg, oldId, newId, isContact)` | Number changed |

### WAState Enum

Connection states: `CONFLICT`, `CONNECTED`, `DEPRECATED_VERSION`, `OPENING`, `PAIRING`, `PROXYBLOCK`, `SMB_TOS_BLOCK`, `TIMEOUT`, `TOS_BLOCK`, `UNLAUNCHED`, `UNPAIRED`, `UNPAIRED_IDLE`

## Labels & Business Features

### Label

Business account labels for organizing chats:

```ts
interface Label {
    id: string;
    name: string;
    hexColor: string;

    getChats(): Promise<Chat[]>;  // Get all chats with this label
}
```

### Client Label Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `getLabels()` | `Promise<Label[]>` | Get all labels |
| `getLabelById(labelId)` | `Promise<Label>` | Get label by ID |
| `getChatLabels(chatId)` | `Promise<Label[]>` | Get labels for a chat |
| `getChatsByLabelId(labelId)` | `Promise<Chat[]>` | Get chats with a label |
| `addOrRemoveLabels(labelIds, chatIds)` | `Promise<void>` | Bulk label management |

### Label Examples

```js
// Get all labels
const labels = await client.getLabels();

// Get chats for a label
const chats = await client.getChatsByLabelId('1');

// Set labels on a chat (replaces all)
const chat = await client.getChatById(chatId);
await chat.changeLabels(['0', '1']);

// Add labels without removing existing
const existing = (await chat.getLabels()).map(l => l.id);
existing.push('2');
await chat.changeLabels(existing);

// Remove all labels
await chat.changeLabels([]);

// Bulk: apply labels to multiple chats
await client.addOrRemoveLabels(['0', '1'], [chatId1, chatId2]);
```

### Customer Notes

Business accounts can attach notes to contacts:

| Method | Returns | Description |
|--------|---------|-------------|
| `addOrEditCustomerNote(userId, note)` | `Promise<void>` | Add/edit customer note |
| `getCustomerNote(userId)` | `Promise<{chatId, content, createdAt, id, modifiedAt, type}>` | Get customer note |

Also available on Chat instances:

```js
const chat = await client.getChatById(chatId);
await chat.addOrEditCustomerNote('Important customer - VIP');
const note = await chat.getCustomerNote();
```

## Orders & Payments

### Order

```ts
interface Order {
    products: Product[];
    subtotal: string;
    total: string;
    currency: string;
    createdAt: number;
}
```

### Product

```ts
interface Product {
    id: string;
    price?: string;
    thumbnailUrl: string;
    currency: string;
    name: string;
    quantity: number;

    getData(): Promise<ProductMetadata>;
}

interface ProductMetadata {
    id: string;
    name: string;
    description: string;
    retailer_id?: string;
}
```

### Payment

```ts
interface Payment {
    id: object;
    paymentCurrency: string;
    paymentAmount1000: number;            // Amount * 1000
    paymentMessageReceiverJid: object;
    paymentTransactionTimestamp: number;
    paymentStatus: number;
    paymentTxnStatus: number;
    paymentNote: string;
}
```

### Order Handling Example

```js
client.on('message', async (msg) => {
    if (msg.type === 'order') {
        const order = await msg.getOrder();
        console.log(`Order: ${order.products.length} items, total: ${order.total} ${order.currency}`);
        
        for (const product of order.products) {
            const metadata = await product.getData();
            console.log(`- ${metadata.name}: ${product.quantity}x ${product.price}`);
        }
    }
    
    if (msg.type === 'payment') {
        const payment = await msg.getPayment();
        console.log(`Payment: ${payment.paymentAmount1000 / 1000} ${payment.paymentCurrency}`);
    }
});
```

## Status & Broadcasts

### Broadcast

Represents status broadcasts:

```ts
interface Broadcast {
    id: { server: string, user: string, _serialized: string };
    timestamp: number;      // Last story timestamp
    totalCount: number;     // Available statuses
    unreadCount: number;    // Not viewed count
    msgs: Message[];        // Status messages

    getChat(): Promise<Chat>;      // Get owner's chat
    getContact(): Promise<Contact>; // Get owner's contact
}
```

### Client Broadcast Methods

| Method | Returns | Description |
|--------|---------|-------------|
| `getBroadcasts()` | `Promise<Broadcast[]>` | Get all status broadcasts |
| `getBroadcastById(contactId)` | `Promise<Broadcast>` | Get broadcast by ID |
| `revokeStatusMessage(messageId)` | `Promise<void>` | Revoke status message |

### Status Examples

```js
// View all statuses
const broadcasts = await client.getBroadcasts();
for (const b of broadcasts) {
    const contact = await b.getContact();
    console.log(`${contact.pushname}: ${b.totalCount} statuses, ${b.unreadCount} unread`);
}

// Post text status
await client.sendMessage('status@broadcast', 'My status text');

// Post styled text status
await client.sendMessage('status@broadcast', 'Styled status', {
    fontStyle: 1,
    backgroundColor: '#0b3296'
});

// Post image status
const media = MessageMedia.fromFilePath('./photo.jpg');
await client.sendMessage('status@broadcast', media, { caption: 'Photo status' });

// Post video status
const video = MessageMedia.fromFilePath('./clip.mp4');
await client.sendMessage('status@broadcast', video);

// Revoke a status
await client.revokeStatusMessage(messageId);
```

### Profile & Presence

| Method | Returns | Description |
|--------|---------|-------------|
| `sendPresenceAvailable()` | `Promise<void>` | Mark as online |
| `sendPresenceUnavailable()` | `Promise<void>` | Mark as offline |
| `setStatus(status)` | `Promise<void>` | Set status message |
| `setDisplayName(displayName)` | `Promise<boolean>` | Set display name |
| `setProfilePicture(media)` | `Promise<boolean>` | Set profile picture |
| `deleteProfilePicture()` | `Promise<boolean>` | Delete profile picture |

## Advanced Patterns

### Call Handling

```ts
interface Call {
    id: string;
    from?: string;              // Caller ID
    timestamp: number;
    isVideo: boolean;
    isGroup: boolean;
    fromMe: boolean;
    canHandleLocally: boolean;
    webClientShouldHandle: boolean;
    participants: object;

    reject(): Promise<void>;
}
```

Example:

```js
client.on('call', async (call) => {
    console.log(`${call.isVideo ? 'Video' : 'Audio'} call from ${call.from}`);
    await call.reject();
    await client.sendMessage(call.from, 'Sorry, I cannot take calls.');
});
```

### Call Links

```js
// Create call link
const link = await client.createCallLink(new Date(), 'video');  // 'video' | 'voice'
await client.sendMessage(chatId, `Join my call: ${link}`);
```

### Reactions

```ts
interface Reaction {
    id: MessageId;
    orphan: number;
    orphanReason?: string;
    timestamp: number;
    reaction: string;       // The emoji
    read: boolean;
    msgId: MessageId;       // Message that was reacted to
    senderId: string;       // Who reacted
    ack?: number;
}

type ReactionList = {
    id: string;
    aggregateEmoji: string;
    hasReactionByMe: boolean;
    senders: Reaction[];
}
```

Example:

```js
// React to message
await msg.react('👍');

// Get all reactions
const reactions = await msg.getReactions();
for (const r of reactions) {
    console.log(`${r.aggregateEmoji}: ${r.senders.length} reactions`);
}
```

### Poll Voting

```ts
interface PollVote {
    voter: string;                     // Voter's ID
    selectedOptions: Array<{           // Selected options (empty = deselected all)
        id: number;
        name: string;
    }>;
    interractedAtTs: number;           // Timestamp of vote
    parentMessage: Message;            // The poll message
}
```

Example:

```js
client.on('vote_update', async (vote) => {
    console.log(`${vote.voter} voted for: ${vote.selectedOptions.map(o => o.name).join(', ')}`);
    
    const allVotes = await vote.parentMessage.getPollVotes();
    console.log(`Total votes: ${allVotes.length}`);
});
```

### State & Connection Management

| Method | Returns | Description |
|--------|---------|-------------|
| `getState()` | `Promise<WAState>` | Get connection state |
| `getWWebVersion()` | `Promise<string>` | Get WhatsApp Web version |
| `resetState()` | `Promise<void>` | Force reset connection |

### Settings & Configuration

| Method | Returns | Description |
|--------|---------|-------------|
| `setBackgroundSync(flag)` | `Promise<void>` | Toggle background sync (requires restart) |
| `setAutoDownloadAudio(flag)` | `Promise<void>` | Toggle auto-download audio |
| `setAutoDownloadDocuments(flag)` | `Promise<void>` | Toggle auto-download docs |
| `setAutoDownloadPhotos(flag)` | `Promise<void>` | Toggle auto-download photos |
| `setAutoDownloadVideos(flag)` | `Promise<void>` | Toggle auto-download videos |

### Building AI Agent Tools

Wrap client operations as async functions for AI frameworks:

```js
async function sendWhatsAppMessage({ to, message }) {
    const chatId = to.includes('@') ? to : `${to}@c.us`;
    const result = await client.sendMessage(chatId, message);
    return { success: true, messageId: result.id._serialized };
}

async function sendWhatsAppImage({ to, imageUrl, caption }) {
    const chatId = to.includes('@') ? to : `${to}@c.us`;
    const media = await MessageMedia.fromUrl(imageUrl);
    const result = await client.sendMessage(chatId, media, { caption });
    return { success: true, messageId: result.id._serialized };
}

async function getRecentMessages({ chatId, limit = 10 }) {
    const chat = await client.getChatById(chatId);
    const messages = await chat.fetchMessages({ limit });
    return messages.map(m => ({
        from: m.from,
        body: m.body,
        timestamp: m.timestamp,
        type: m.type,
        hasMedia: m.hasMedia
    }));
}

async function isOnWhatsApp({ phoneNumber }) {
    const id = phoneNumber.includes('@') ? phoneNumber : `${phoneNumber}@c.us`;
    return {
        phoneNumber,
        registered: await client.isRegisteredUser(id)
    };
}

async function createWhatsAppGroup({ name, participants }) {
    const participantIds = participants.map(p => 
        p.includes('@') ? p : `${p}@c.us`
    );
    const result = await client.createGroup(name, participantIds);
    return {
        success: true,
        groupId: result.gid._serialized,
        participants: result.participants
    };
}
```

### Deprecated Features

List and Buttons are deprecated by WhatsApp but still available in library:

```ts
class List {
    constructor(
        body: string,
        buttonText: string,
        sections: Array<{ title: string, rows: Array<{ title: string, description?: string }> }>,
        title?: string,
        footer?: string
    )
}

class Buttons {
    constructor(
        body: string,
        buttons: Array<{ id?: string, body: string }>,
        title?: string,
        footer?: string
    )
}
```

Avoid using these for new implementations as WhatsApp may remove support.