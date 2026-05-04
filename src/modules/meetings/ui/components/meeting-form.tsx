"use client";
import { z } from "zod";
import { toast } from "sonner";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useTRPC } from "@/trpc/client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CommandSelect } from "@/components/command-select";
import { GeneratedAvatar } from "@/components/generated-avatar";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

import { MeetingGetOne } from "../../types";
import { meetingsInsertSchema } from "../../schemas";

import { NewAgentDialog } from "@/modules/agents/ui/components/new-agent-dialog";
import { useRouter } from "next/navigation";

interface MeetingFormProps {
  onSuccess?: (id?: string) => void;
  onCancel?: () => void;
  initialValues?: MeetingGetOne;
  type?: "mock" | "interview";
};

export const MeetingForm = ({
  onSuccess,
  onCancel,
  initialValues,
  type,
}: MeetingFormProps) => {
  const trpc = useTRPC();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [openNewAgentDialog, setOpenNewAgentDialog] = useState(false);
  const [agentSearch, setAgentSearch] = useState("");

  const agents = useQuery(
    trpc.agents.getMany.queryOptions({
      pageSize: 100,
      search: agentSearch,
    }),
  );

  const createMeeting = useMutation(
    trpc.meetings.create.mutationOptions({
      onSuccess: async (data) => {
        await queryClient.invalidateQueries(
          trpc.meetings.getMany.queryOptions({}),
        );
        await queryClient.invalidateQueries(
          trpc.premium.getFreeUsage.queryOptions(),
        );

        onSuccess?.(data.id);
      },
      onError: (error) => {
        toast.error(error.message);

        if (error.data?.code === "FORBIDDEN") {
          router.push("/upgrade");
        }
      },
    }),
  );

  const updateMeeting = useMutation(
    trpc.meetings.update.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries(
          trpc.meetings.getMany.queryOptions({}),
        );

        if (initialValues?.id) {
          await queryClient.invalidateQueries(
            trpc.meetings.getOne.queryOptions({ id: initialValues.id }),
          );
        }
        onSuccess?.();
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  const form = useForm<z.infer<typeof meetingsInsertSchema>>({
    resolver: zodResolver(meetingsInsertSchema),
    defaultValues: {
      name: initialValues?.name ?? "",
      agentId: initialValues?.agentId ?? "",
      type: (initialValues?.type as "mock" | "interview" | undefined) ?? type ?? "mock",
      participantEmail: initialValues?.participantEmail ?? "",
      scheduledAt: initialValues?.scheduledAt ? new Date(initialValues.scheduledAt) : undefined,
      problemIds: initialValues?.problemIds ?? "",
    },
  });

  const isEdit = !!initialValues?.id;
  const isPending = createMeeting.isPending || updateMeeting.isPending;

  const onSubmit = (values: z.infer<typeof meetingsInsertSchema>) => {
    const formattedValues = {
      ...values,
      participantEmail: values.participantEmail || undefined,
    };

    if (isEdit && initialValues?.id) {
      updateMeeting.mutate({ ...formattedValues, id: initialValues.id });
    } else {
      createMeeting.mutate(formattedValues);
    }
  };

  return (
    <>
      <NewAgentDialog open={openNewAgentDialog} onOpenChange={setOpenNewAgentDialog} />
      <Form {...form}>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <FormField
            name="name"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="e.g. Math Consultations" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {type === "mock" && (
            <FormField
              name="agentId"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Agent</FormLabel>
                  <FormControl>
                    <CommandSelect
                      options={(agents.data?.items ?? []).map((agent) => ({
                        id: agent.id,
                        value: agent.id,
                        children: (
                          <div className="flex items-center gap-x-2">
                            <GeneratedAvatar
                              seed={agent.name}
                              variant="botttsNeutral"
                              className="border size-6"
                            />
                            <span>{agent.name}</span>
                          </div>
                        )
                      }))}
                      onSelect={field.onChange}
                      onSearch={setAgentSearch}
                      value={field.value ?? ""}
                      placeholder="Select an agent"
                    />
                  </FormControl>
                  <FormDescription>
                    Not found what you&apos;re looking for?{" "}
                    <button
                      type="button"
                      className="text-primary hover:underline"
                      onClick={() => setOpenNewAgentDialog(true)}
                    >
                      Create new agent
                    </button>
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          {type === "interview" && (
            <>
              <FormField
                name="participantEmail"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Candidate Email</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value ?? ""} placeholder="candidate@example.com" />
                    </FormControl>
                    <FormDescription>
                      The interview invitation will be sent to this email.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name="scheduledAt"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Scheduled Date & Time</FormLabel>
                    <FormControl>
                      <Input 
                        type="datetime-local" 
                        {...field} 
                        value={field.value ? new Date(new Date(field.value).getTime() - new Date(field.value).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ""}
                        onChange={(e) => field.onChange(new Date(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name="problemIds"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Coding Challenges</FormLabel>
                    <FormControl>
                      <CommandSelect
                        options={[
                          { id: "two-sum", value: "two-sum", children: "Two Sum" },
                          { id: "valid-parentheses", value: "valid-parentheses", children: "Valid Parentheses" },
                          { id: "merge-intervals", value: "merge-intervals", children: "Merge Intervals" },
                          { id: "lru-cache", value: "lru-cache", children: "LRU Cache" },
                        ]}
                        onSelect={(val) => {
                          const selected = (field.value || "").split(",").filter(Boolean);
                          if (!selected.includes(val)) {
                            field.onChange([...selected, val].join(","));
                          }
                        }}
                        value=""
                        placeholder="Select a problem to add..."
                      />
                    </FormControl>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {(field.value || "").split(",").filter(Boolean).map(id => (
                        <Badge key={id} variant="secondary" className="gap-1 pr-1">
                          {id}
                          <button 
                            type="button" 
                            onClick={() => field.onChange(field.value?.split(",").filter(s => s !== id).join(","))}
                            className="hover:text-destructive"
                          >
                            ×
                          </button>
                        </Badge>
                      ))}
                    </div>
                    <FormDescription>
                      The problems selected will be available during the interview.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </>
          )}
          <div className="flex justify-between gap-x-2">
            {onCancel && (
              <Button
                variant="ghost"
                disabled={isPending}
                type="button"
                onClick={() => onCancel()}
              >
                Cancel
              </Button>
            )}
            <Button disabled={isPending} type="submit">
              {isEdit ? "Update" : "Create"}
            </Button>
          </div>
        </form>
      </Form>
    </>
  );
};
