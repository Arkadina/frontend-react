import { useCallback, useEffect, useState } from "react";
import { useFilePicker } from "use-file-picker";
import { FileAmountLimitValidator, FileTypeValidator, FileSizeValidator } from "use-file-picker/validators";
import { CircleCheck, CircleX, Loader2, UserPen } from "lucide-react";
import { useDebounce } from "@uidotdev/usehooks";
import { AnimatePresence, motion } from "motion/react";

import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useUserStore } from "@/providers/UserStoreProvider";
import { createClient } from "@/utils/supabase/client";
import { toast } from "sonner";

// TODO: refazer o design.
export default function UserCompleteForm() {
  const supabase = createClient();

  const user = useUserStore((state) => state.user);
  const setUser = useUserStore((state) => state.setUser);

  const { openFilePicker, filesContent } = useFilePicker({
    readAs: "ArrayBuffer",
    accept: ["image/jpeg", "image/png", "image/jpg"],
    multiple: false,
    validators: [
      new FileAmountLimitValidator({ max: 1 }),
      new FileTypeValidator(["jpg", "png", "jpeg"]),
      new FileSizeValidator({ maxFileSize: 5 * 1024 * 1024 /* 5 MB */ }),
    ],
  });

  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const debouncedUsernameValue = useDebounce<string>(username, 350);

  useEffect(() => {
    if (debouncedUsernameValue && debouncedUsernameValue.length >= 4) {
      const getAvailability = async () => {
        try {
          const { data } = await supabase
            .from("usernames")
            .select("username")
            .ilike("username", `${debouncedUsernameValue}`)
            .limit(1);

          if (!data || data.length > 0) {
            setIsAvailable(false);
            return;
          }

          setIsAvailable(true);
        } catch {
          setIsAvailable(false);
        }
      };

      getAvailability();
    }
  }, [debouncedUsernameValue]);

  const handleSaveUserData = useCallback(async () => {
    setLoading(true);

    try {
      if (user) {
        // TODO: normalizar o nome de usuário antes de salvar (remover espaços e caracteres especiais).
        const userData = {
          username,
          complete: true,
        } as { username: string; complete: boolean; avatar_url: string };

        if (filesContent.length > 0) {
          const avatarPath = `${user.id}/avatar.png`;
          const avatarExtension = filesContent[0].name.split(".").pop();

          // TODO: salvar a imagem via edge function:
          // https://github.com/supabase/supabase/blob/master/examples/edge-functions/supabase/functions/file-upload-storage/index.ts

          await supabase.storage.from("users").upload(avatarPath, filesContent[0].content, {
            contentType: `image/${avatarExtension}`,
            cacheControl: "600",
          });

          const {
            data: { publicUrl },
          } = await supabase.storage.from("users").getPublicUrl(avatarPath);

          userData.avatar_url = publicUrl;
        }

        await supabase.from("users").update(userData).eq("id", user.id);

        setUser({
          ...user,
          ...userData,
        });
      }
    } catch {
      toast.error("Ocorreu um erro ao salvar os dados do usuário. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }, [username, filesContent, user]);

  if (!user || user.complete === true || user.complete === null) return null;

  return (
    <Dialog open>
      <DialogContent className="w-[425px] [--dialog-p:--spacing(6)]">
        <DialogHeader className="items-center text-center space-y-2">
          <DialogTitle className="text-2xl font-semibold tracking-tight">Complete seu perfil</DialogTitle>

          <p className="text-sm text-muted-foreground text-center">
            Escolha um nome de usuário e uma foto para personalizar sua conta.
          </p>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Avatar */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative group">
              {filesContent.length > 0 ? (
                <img
                  className="h-24 w-24 rounded-full object-cover ring-4 ring-background"
                  src={URL.createObjectURL(new Blob([filesContent[0].content]))}
                />
              ) : (
                <div className="flex items-center justify-center h-24 w-24 rounded-full bg-primary-soft text-primary-soft-foreground ring-4 ring-background">
                  <UserPen className="h-8 w-8" />
                </div>
              )}
            </div>
            <Button onClick={openFilePicker} variant="outline" size="sm" className="rounded-full">
              Escolher foto
            </Button>
            <p className="text-xs text-muted-foreground">PNG ou JPG • máximo 5MB</p>
          </div>

          {/* Username */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="username">Nome de usuário</Label>

              <AnimatePresence mode="wait">
                {isAvailable !== null && username.length > 3 && (
                  <motion.div
                    initial={{ opacity: 0, y: -3 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-1"
                  >
                    {isAvailable ? (
                      <>
                        <CircleCheck size={15} className="text-success" />
                        <span className="text-xs text-success">Disponível</span>
                      </>
                    ) : (
                      <>
                        <CircleX size={15} className="text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">Indisponível</span>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="ex: joaosilva"
              className="h-11"
            />

            <AnimatePresence>
              {username.length > 0 && username.length <= 3 && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="text-xs text-muted-foreground"
                >
                  Use pelo menos 4 caracteres
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>

        <DialogFooter className="mt-6">
          <Button
            onClick={handleSaveUserData}
            disabled={username.length < 4 || loading || !isAvailable}
            className="w-full h-11"
          >
            {loading ? <Loader2 className="animate-spin" /> : "Finalizar cadastro"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
