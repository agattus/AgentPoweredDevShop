# Project spec: Order tracker

Client: Sunrise Bakery (fictional practice client)
Contact: Maya, operations manager
Signed off on: 2026-12-14 (practice)

## Goal

Sunrise Bakery tracks custom cake orders in a shared spreadsheet. Orders get lost, statuses are out of date and nobody knows what's due tomorrow. They need a simple internal web tool that shows every order, its status and its due date in one place.

## Users

- **Counter staff:** take orders and record them.
- **Bakers:** see what's due and mark orders as in progress or ready.
- **Maya:** reviews the week's orders and exports them for the accountant.

## Scope

In scope:

- Order list with customer, item, quantity, due date and status
- Creating an order
- Changing an order's status
- Filtering by status and searching by customer name
- Highlighting orders due today or overdue
- CSV export of the current list

Out of scope:

- Sign-in and user accounts (the tool runs on the shop's private network for now)
- Payments, invoices and customer notifications
- Editing or deleting orders after creation (cancel by setting status to "cancelled")
- Hosting setup (runs on the shop's office computer)

## Requirements

1. An order has a customer name, phone number (optional), item, quantity, due date, notes (optional) and status.
2. Status is one of: new, in progress, ready, collected, cancelled. New orders start as "new".
3. The list is sorted by due date, earliest first.
4. Orders that are due today or overdue and not yet collected or cancelled are highlighted.
5. Data is kept between restarts.

## Acceptance criteria

- [ ] Staff can create an order with customer, item, quantity and due date, and it appears in the list with status "new".
- [ ] The form refuses an order with a missing customer, missing item, a quantity below 1 or an invalid date, and says what's wrong.
- [ ] Staff can change an order's status from the list.
- [ ] Filtering by status shows only orders with that status.
- [ ] Searching by part of a customer name shows only matching orders.
- [ ] Orders due today or overdue, and not collected or cancelled, are visibly highlighted.
- [ ] "Export CSV" downloads the current list with a header row.
- [ ] Orders are still there after the app restarts.

## Constraints

- Tech stack or hosting requirements: must run on a Windows office PC with Node.js installed; no paid services.
- Existing systems to integrate with: none.
- May client code or data be sent to cloud AI providers? Code yes; real customer data no.
- Deadline: practice project.

## Deliverables

- Source code in a repository the client owns or receives
- Setup and run instructions
- Test suite (unit, API and browser tests)
- Handover notes with known limitations
