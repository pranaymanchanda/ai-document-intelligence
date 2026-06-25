"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { RoleBadge } from "@/components/ui/Badge";
import { useAuth } from "@/hooks/useAuth";
import { authApi, getErrorMessage } from "@/lib/api";

const passwordSchema = z.object({
  current_password: z.string().min(1, "Required"),
  new_password: z
    .string()
    .min(8, "At least 8 characters")
    .regex(/[A-Z]/, "Must contain uppercase")
    .regex(/[0-9]/, "Must contain a number"),
  confirm_password: z.string(),
}).refine((d) => d.new_password === d.confirm_password, {
  message: "Passwords do not match",
  path: ["confirm_password"],
});

type PasswordFormValues = z.infer<typeof passwordSchema>;

export default function SettingsPage() {
  const { user } = useAuth();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordFormValues>({ resolver: zodResolver(passwordSchema) });

  const changePasswordMutation = useMutation({
    mutationFn: ({ current_password, new_password }: { current_password: string; new_password: string }) =>
      authApi.changePassword(current_password, new_password),
    onSuccess: () => {
      toast.success("Password changed successfully.");
      reset();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });

  const onSubmit = (data: PasswordFormValues) =>
    changePasswordMutation.mutate({
      current_password: data.current_password,
      new_password: data.new_password,
    });

  return (
    <>
      <Navbar title="Settings" />
      <div className="flex-1 p-6 overflow-auto max-w-2xl">
        {/* Profile info */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Profile</h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center text-sm py-2 border-b">
              <span className="text-gray-500">Full Name</span>
              <span className="font-medium text-gray-900">{user?.full_name}</span>
            </div>
            <div className="flex justify-between items-center text-sm py-2 border-b">
              <span className="text-gray-500">Email</span>
              <span className="font-medium text-gray-900">{user?.email}</span>
            </div>
            <div className="flex justify-between items-center text-sm py-2">
              <span className="text-gray-500">Role</span>
              {user && <RoleBadge role={user.role} />}
            </div>
          </div>
        </section>

        {/* Change password */}
        <section className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Change Password</h2>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Current Password"
              type="password"
              autoComplete="current-password"
              error={errors.current_password?.message}
              {...register("current_password")}
            />
            <Input
              label="New Password"
              type="password"
              autoComplete="new-password"
              error={errors.new_password?.message}
              helpText="Min 8 characters, 1 uppercase, 1 number"
              {...register("new_password")}
            />
            <Input
              label="Confirm New Password"
              type="password"
              autoComplete="new-password"
              error={errors.confirm_password?.message}
              {...register("confirm_password")}
            />
            <Button
              type="submit"
              isLoading={changePasswordMutation.isPending}
            >
              Update Password
            </Button>
          </form>
        </section>
      </div>
    </>
  );
}
