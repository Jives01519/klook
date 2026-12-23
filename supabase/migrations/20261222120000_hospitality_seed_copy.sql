UPDATE public.content_items
SET
  title = CASE title
    WHEN 'Fast Approvals' THEN 'Hotel Stay Reviews'
    WHEN 'Priority Review' THEN 'Priority Hotel Stay Reviews'
    WHEN 'Product Approved' THEN 'Hotel Stay Review Approved'
    WHEN 'Platform Review' THEN 'Guest Stay Review'
    WHEN 'New Categories' THEN 'New Hotel Destinations'
    ELSE title
  END,
  message = CASE title
    WHEN 'Fast Approvals' THEN 'Submit your hotel stay reviews early to receive activity approval updates.'
    WHEN 'Priority Review' THEN 'Diamond members receive priority review for their hotel stay activities.'
    WHEN 'Product Approved' THEN 'Your review for "Marina Bay Sands - Premier Suite" has been approved.'
    WHEN 'Platform Review' THEN 'The hotel stay review process was clear and easy to follow.'
    WHEN 'New Categories' THEN 'Explore new city stays and resort listings in our hotel review activities.'
    ELSE message
  END
WHERE title IN ('Fast Approvals', 'Priority Review', 'Product Approved', 'Platform Review', 'New Categories');
