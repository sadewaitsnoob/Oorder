"use client"

import { useState } from "react"
import { Pencil, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { apiRequest } from "@/lib/api"

import { useQueryClient } from "@tanstack/react-query"

import EditMenuDialog, {
  type MenuFormValues,
} from "../../components/EditMenuDialog"

import type { Items } from "../Columns"
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog"

interface MenuActionsProps {
  menu: Items
}

function MenuActions({ menu }: MenuActionsProps) {
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteError, setDeleteError] = useState("")

  const queryClient = useQueryClient()

  const handleEdit = async (data: MenuFormValues) => {
    await apiRequest(`/api/admin/menu/${menu.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        name: data.name.trim(),
        category: data.category,
        price: data.price,
        imageUrl: data.image.trim() || null,
        isAvailable: data.avaliable,
      }),
    })

    await queryClient.invalidateQueries({
      queryKey: ["menu"],
    })
  }

  async function handleDelete() {
    setDeleteError("")

    try {
      await apiRequest(`/api/admin/menu/${menu.id}`, {
        method: "DELETE",
      })

      setDeleteOpen(false)

      await queryClient.invalidateQueries({
        queryKey: ["menu"],
      })
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : "Failed to delete menu"
      )
    }
  }

  return (
    <>
      <div className="flex items-center gap-2">
        <Button
          variant="default"
          className="w-8 aspect-square p-5"
          onClick={() => setEditOpen(true)}
        >
          <Pencil className="size-4" />
        </Button>

        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogTrigger
            className="
              flex size-10 items-center justify-center
              rounded-xl bg-red-700 text-primary-foreground
              transition-colors hover:bg-red-600
            "
          >
            <Trash2 className="size-4" />
          </AlertDialogTrigger>

          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Delete {menu.name}?
              </AlertDialogTitle>

              <AlertDialogDescription>
                This menu will be hidden from customers. This action
                cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>

            {deleteError && (
              <p className="text-xs text-destructive">{deleteError}</p>
            )}

            <AlertDialogFooter>
              <AlertDialogCancel>
                Cancel
              </AlertDialogCancel>

              <AlertDialogAction
                variant="destructive"
                onClick={handleDelete}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <EditMenuDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        menu={{
          name: menu.name,
          category: menu.category,
          price: menu.price,
          image: menu.image,
          avaliable: menu.avaliable
        }}
        onSubmit={handleEdit}
      />
    </>
  )
}

export default MenuActions
