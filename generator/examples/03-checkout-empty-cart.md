Title: Checkout must not be possible with an empty cart

Preconditions: user is logged in as standard_user, the cart is empty.

Steps:
1. Open the cart.
2. Click "Checkout".
3. Fill First Name "Ann", Last Name "Lee", Zip "01001" and click "Continue".
4. Click "Finish".

Expected result:
- The user cannot place an order with no items: either Checkout is disabled,
  or an error is shown and the "Thank you for your order!" page is never displayed.
