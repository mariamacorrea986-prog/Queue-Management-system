import client from './client'

export async function listMyClaims() {
  const { data } = await client.get('/priority-claims/mine')
  return data.data
}

// category: pregnant | with_child | disability | sick
export async function requestPriority(category) {
  const { data } = await client.post('/priority-claims', { category })
  return data.data
}
