# Collaboration model

Planora stores collaboration records in the version 2 workspace snapshot. Existing version 1 data is migrated when read.

## Task discussion

Task details include a persisted discussion. Comments can mention members with their short code, such as `@AM`, and can include attachment metadata. Mentions create unread notifications for the referenced member. Comments and task changes also create workspace activity events.

## Notifications and preferences

Notifications are scoped to a user and can be marked as read. Each member has persisted settings for task updates, mentions, and the weekly digest. The access selector can switch to another seeded membership to verify each user’s notification state.

## Invitations

Workspace admins can create invitations with an email, role, and optional first project. Pending invitations appear above the team directory and create an activity event. Sending external email is reserved for a future backend adapter.

## Calendar

Members with task-management access can create shared November events. Task deadlines remain editable in task details, and both task deadlines and shared events appear in the calendar.
