/**
 * Cascade-delete all data for a user account.
 * Safe to call for any plan; for non-business accounts the product/review
 * steps are no-ops because the queries return empty sets.
 *
 * Does NOT delete the auth.users row — callers do that themselves so they
 * can return the right error if it fails.
 */
export async function deleteUserData(userId, supabaseAdmin) {
  // 1. Collect owned product IDs
  const { data: ownedProducts } = await supabaseAdmin
    .from('products').select('id').eq('owner_id', userId)
  const productIds = ownedProducts?.map(p => p.id) ?? []

  // 2. Delete product storage images
  for (const id of productIds) {
    const { data: files } = await supabaseAdmin.storage
      .from('product-images').list(id)
    if (files?.length) {
      await supabaseAdmin.storage
        .from('product-images').remove(files.map(f => `${id}/${f.name}`))
    }
  }

  // 3. Delete brand cover (stored under product-images/{userId}/)
  const { data: brandFiles } = await supabaseAdmin.storage
    .from('product-images').list(userId)
  if (brandFiles?.length) {
    await supabaseAdmin.storage
      .from('product-images').remove(brandFiles.map(f => `${userId}/${f.name}`))
  }

  // 4. Delete avatar
  const { data: avatarFiles } = await supabaseAdmin.storage
    .from('avatars').list(userId)
  if (avatarFiles?.length) {
    await supabaseAdmin.storage
      .from('avatars').remove(avatarFiles.map(f => `${userId}/${f.name}`))
  }

  // 5. Nullify owner_id on orders so buyer history is preserved
  if (productIds.length) {
    await supabaseAdmin.from('orders')
      .update({ owner_id: null }).in('product_id', productIds)
  }

  // 6. Delete reviews for owned products
  if (productIds.length) {
    await supabaseAdmin.from('reviews')
      .delete().in('product_id', productIds)
  }

  // 7. Delete products
  if (productIds.length) {
    await supabaseAdmin.from('products')
      .delete().eq('owner_id', userId)
  }

  // 8. Delete discount codes
  await supabaseAdmin.from('discount_codes').delete().eq('owner_id', userId)

  // 9. Delete notifications
  await supabaseAdmin.from('notifications').delete().eq('user_id', userId)

  // 10. Delete user-scoped tables
  await supabaseAdmin.from('saved_items').delete().eq('user_id', userId)
  await supabaseAdmin.from('body_twins').delete().eq('user_id', userId)
  await supabaseAdmin.from('profiles').delete().eq('user_id', userId)
  await supabaseAdmin.from('subscriptions').delete().eq('user_id', userId)
}

// Orders still open for this person, as a buyer or as the seller.
// Accounts with open orders must not be deleted, or the other side is stranded.
export async function openOrdersFor(userId, supabaseAdmin) {
  const open = ['pending', 'confirmed']
  const [{ count: asBuyer }, { count: asSeller }] = await Promise.all([
    supabaseAdmin.from('orders').select('id', { count: 'exact', head: true }).eq('user_id', userId).in('status', open),
    supabaseAdmin.from('orders').select('id', { count: 'exact', head: true }).eq('owner_id', userId).in('status', open),
  ])
  return (asBuyer || 0) + (asSeller || 0)
}
