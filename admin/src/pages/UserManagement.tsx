import { useState, type FC } from "react"
import axios from "axios"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { Mail, Trash2 } from "lucide-react"
import { deleteUser, getAllUsers, updateUser } from "@/utils/api/adminService.ts"
import { UsersTable } from "@/components/users/UsersTable.tsx"
import { UserEditDialog } from "@/components/users/UserEditDialog.tsx"
import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx"
import type { UserType } from "@/utils/types/user.ts"

const USERS_QUERY_KEY = ["admin", "users"]

export const UserManagement: FC = () => {
  const queryClient = useQueryClient()
  const [selectedUser, setSelectedUser] = useState<UserType>()
  const [userToDelete, setUserToDelete] = useState<UserType>()
  const [confirmationEmail, setConfirmationEmail] = useState("")

  const {
    data: users,
    isPending,
    isError,
  } = useQuery({
    queryKey: USERS_QUERY_KEY,
    queryFn: getAllUsers,
  })

  const updateMutation = useMutation({
    mutationFn: updateUser,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY })
      setSelectedUser(undefined)
      toast.success("Uživatel uložen")
    },
    onError: () => toast.error("Uživatele se nepodařilo uložit"),
  })

  const deleteMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY })
      setUserToDelete(undefined)
      setConfirmationEmail("")
      toast.success("Účet byl odstraněn a osobní údaje anonymizovány")
    },
    onError: (error) => {
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined
      toast.error(message ?? "Uživatele se nepodařilo odstranit")
    },
  })

  /*
   * mailto: se všemi adresami. Pozor, u většího počtu uživatelů delší URL
   * mailový klient utne — na opravdovou hromadnou korespondenci je
   * newsletter, tohle je jen zkratka.
   */
  const mailtoAll = users?.length
    ? `mailto:${users.map((user) => user.email).join(",")}`
    : undefined

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Správa uživatelů</h1>
        <Button asChild variant="outline" disabled={!mailtoAll}>
          <a href={mailtoAll ?? "#"}>
            <Mail className="size-4" />
            Napsat všem
          </a>
        </Button>
      </header>

      {isError ? (
        <p className="text-sm text-destructive">
          Uživatele se nepodařilo načíst.
        </p>
      ) : (
        <UsersTable
          users={users ?? []}
          isLoading={isPending}
          onRowClick={setSelectedUser}
          onDelete={(user) => {
            setConfirmationEmail("")
            setUserToDelete(user)
          }}
        />
      )}

      <UserEditDialog
        user={selectedUser}
        open={selectedUser !== undefined}
        onClose={() => setSelectedUser(undefined)}
        onSubmit={(user) => updateMutation.mutate(user)}
        isSaving={updateMutation.isPending}
      />

      <AlertDialog
        open={userToDelete !== undefined}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) {
            setUserToDelete(undefined)
            setConfirmationEmail("")
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Odstranit uživatelský účet?</AlertDialogTitle>
            <AlertDialogDescription>
              Účet {userToDelete?.email} bude označen jako odstraněný, osobní
              údaje anonymizovány a přihlášení zneplatněna. Historické záznamy
              zůstanou zachovány. Před odstraněním musí být odpojeno automatické
              obchodování.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <label htmlFor="delete-user-confirm-email" className="text-sm font-medium">
              Pro potvrzení napište e-mail uživatele
            </label>
            <Input
              id="delete-user-confirm-email"
              autoComplete="off"
              value={confirmationEmail}
              onChange={(event) => setConfirmationEmail(event.target.value)}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Zrušit
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={
                deleteMutation.isPending ||
                !userToDelete ||
                confirmationEmail.trim() !== userToDelete.email
              }
              onClick={(event) => {
                event.preventDefault()
                if (userToDelete && confirmationEmail.trim() === userToDelete.email) {
                  deleteMutation.mutate({ id: userToDelete.id, email: userToDelete.email })
                }
              }}
            >
              <Trash2 className="size-4" />
              {deleteMutation.isPending ? "Odstraňuji…" : "Odstranit účet"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
