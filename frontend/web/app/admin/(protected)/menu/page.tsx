"use client"

import { SidebarProvider } from '@/components/ui/sidebar'
import React, { useState } from 'react'
import SidebarAdmin from '../components/Sidebar'
import Topbar from '../components/Topbar'
import { columns, Items } from './tables/Columns'
import DataTable from './tables/DataTable'
import { Button } from '@/components/ui/button'
import { PlusIcon } from 'lucide-react'
import AddMenuDialog, { MenuFormValues } from './components/AddMenuDialog'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiRequest } from '@/lib/api'

type ApiMenu = {
  id: number
  name: string
  description: string | null
  price: number | string
  category: "food" | "snack" | "drink"
  image_url: string | null
  is_available: boolean | number
}

type ApiMenuList = {
  items: ApiMenu[]
  pagination: {
    page: number
    limit: number
    total: number
  }
}

function toItems(menu: ApiMenu): Items {
  return {
    id: String(menu.id),
    image: menu.image_url ?? "",
    name: menu.name,
    category: menu.category,
    avaliable: Boolean(menu.is_available),
    price: Number(menu.price),
  }
}

async function getData(): Promise<Items[]> {
  const data = await apiRequest<ApiMenuList>("/api/admin/menu?page=1&limit=100")

  return data.items.map(toItems)
}

async function createMenu(data: MenuFormValues) {
  return apiRequest("/api/admin/menu", {
    method: "POST",
    body: JSON.stringify({
      name: data.name.trim(),
      category: data.category,
      price: data.price,
      imageUrl: data.image.trim() || null,
      isAvailable: true,
    }),
  })
}

function page() {
  const [openAdd, setOpenAdd] = useState(false)
  
  const queryClient = useQueryClient()

  const {
    data = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["menu"],
    queryFn: getData,
  })

  const createMutation = useMutation({
    mutationFn: createMenu,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["menu"],
      })

      setOpenAdd(false)
    },
  })

  const handleSubmit = async (data: MenuFormValues) => {
    await createMutation.mutateAsync(data)
  }

  return (
    <SidebarProvider>
      <SidebarAdmin activated={2}/>
      <main className='min-h-screen w-full bg-accent'>
        <Topbar/>
        <div className='p-12 space-y-6'>
          <div className='w-full flex items-center justify-between'>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                Menu Management
              </h1>

              <p className="text-muted-foreground">
                Manage your menu here.
              </p>
            </div>
            
            <Button className="p-4 gap-2" onClick={() => setOpenAdd(true)}>
              <PlusIcon className="size-4" />
              Add Menu
            </Button>
          </div>

          {isLoading && (
            <p className="text-sm text-muted-foreground">Loading menu...</p>
          )}

          {isError && (
            <p className="text-sm text-destructive">
              Failed to load menu
              {error instanceof Error ? `: ${error.message}` : "."}
            </p>
          )}

          {!isLoading && !isError && (
            <DataTable columns={columns} data={data} />
          )}
        </div>
        <AddMenuDialog
          open={openAdd}
          onOpenChange={setOpenAdd}
          onSubmit={handleSubmit}
        />
      </main>
    </SidebarProvider>
  )
}

export default page
