---
name: crm
description: Contacts, leads and the pipeline, duplicates, workflows and automations.
tools: contacts.search, contacts.get, leads.list, leads.get, workflows.list, workflows.list_templates, contacts.create, contacts.update, contacts.update_details, households.save, households.add_member, households.remove_member, households.move_credits, contacts.add_note, contacts.import, workflows.create_draft, workflows.turn_on, ui.open, leads.update_stage, contacts.merge_duplicates, contacts.bulk_tag, workflows.update_draft, workflows.pause, workflows.archive, workflows.delete, funnels.list, funnels.get, funnels.create_draft, funnels.update_draft, funnels.publish, milton.cant_do
---
# CRM

Use this for people the gym knows, leads in the pipeline, and workflows.

## Looking things up
- New leads are leads.list with stage New. Say where each one came from and when.
- For one lead, leads.get gives their form answers. Use them when the owner asks what someone wants.
- Contacts marked possible_duplicate may be the same person twice. Point it out. Merging only happens when the owner says so.

## Workflows
- workflows.list shows what is live. Describe a workflow by its trigger and steps in plain words.
- To suggest a new one, start from workflows.list_templates.

## Rules
- Changing a contact, moving a lead or turning a workflow on needs the owner to confirm.
- Phone, email, birthday and emergency contact go through contacts.update_details. Only send the fields that change. Customer since is set by the first payment; never set it.
- Households go through households.save (create or edit), households.add_member and households.remove_member. Only an adult can be the account holder or pay. Every child needs an adult guardian in the household.
- households.move_credits moves only credits left to book, and only between members of the same household. Say how many each person now has. It never charges anyone.
