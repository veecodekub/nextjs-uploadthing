"use client";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { FileUpload } from "@/db/schema";
import { useUploadThing } from "@/lib/uploadthing";
import { cn } from "@/lib/utils";
import Image from "next/image";
import React from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";

export default function Home() {
  const [preview, setPreview] = React.useState<string | null>(null);
  const [file, setFile] = React.useState<File | null>(null);
  const [progress, setProgress] = React.useState<number>(0);
  const [uploads, setUploads] = React.useState<FileUpload[]>([]);
  const [isDeleting, startDeleteTransition] = React.useTransition();

  const { startUpload, isUploading } = useUploadThing("mediaUploader", {
    onClientUploadComplete: async (res) => {
      console.log("Upload Complete:", res);
      await fetchUploads();
      setPreview(null);
      setFile(null);
      setProgress(0);
      toast.success(`Upload Complete: ${res[0].name}`);
    },
    onUploadProgress: setProgress,
    onUploadError: (error) => {
      console.error("Upload Error:", error);
      toast.error(`Upload Failed: ${error.message}`);
    },
  });

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "image/*": [], "video/*": [] },
    multiple: false,
    maxFiles: 1,
    onError: (err) => {
      console.error(err);
      toast.error(err.message);
    },
    onDrop: (files) => {
      const f = files[0];
      setPreview(URL.createObjectURL(f));
      setFile(f);
    },
  });

  const fetchUploads = async () => {
    const res = await fetch("/api/uploads");
    const data = (await res.json()) as FileUpload[];
    setUploads(data);
  };

  const deleteAllUploads = async () => {
    startDeleteTransition(async () => {
      try {
        const urls = uploads.map((u) => u.url);
        await fetch(`/api/uploadthing`, {
          method: "DELETE",
          body: JSON.stringify({ urls }),
        });
        toast.success("All uploads deleted");
        await fetchUploads();
      } catch (error) {
        console.error("Delete All Error:", error);
        toast.error("Failed to delete all uploads");
      }
    });
  };

  React.useEffect(() => {
    fetchUploads();
  }, []);

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">File Upload</h1>
        <div
          {...getRootProps()}
          className={cn(
            "border border-dashed rounded-lg p-12 text-center cursor-pointer transition",
            isDragActive
              ? "border-blue-500 bg-blue-50"
              : "border-gray-300 bg-white"
          )}
        >
          <input {...getInputProps()} />
          {!preview ? (
            <p className="text-gray-600">
              Drag & drop a file here, or click to select a file
            </p>
          ) : (
            <div className="space-y-4">
              {file?.type.startsWith("image/") ? (
                <Image
                  src={preview}
                  alt="Preview"
                  width={400}
                  height={200}
                  className="max-h-64 mx-auto rounded"
                />
              ) : (
                <video
                  src={preview}
                  controls
                  className="max-h-64 mx-auto rounded"
                />
              )}
              <p className="text-sm">{file?.name}</p>
            </div>
          )}
          <p className="mt-4 text-sm text-gray-500">
            (Supported formats: Images and Videos)
          </p>
        </div>

        {file && !isUploading && (
          <Button onClick={() => startUpload([file])} className="w-full">
            Upload
          </Button>
        )}

        {isUploading && (
          <div className="space-y-2">
            <Progress value={progress} className="w-full" />
            <p className="tex-xs text-gray-600">Uploading... {progress}%</p>
          </div>
        )}

        {uploads.length > 0 && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-semibold">
                Files ({uploads.length})
              </h2>
              <Button
                size="sm"
                className="cursor-pointer"
                onClick={deleteAllUploads}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <>
                    <Spinner /> Deleting...
                  </>
                ) : (
                  "Delete All"
                )}
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {uploads.map((u) => (
                <MediaPreview
                  key={u.id}
                  upload={u}
                  fetchUploads={fetchUploads}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MediaPreview({
  upload,
  fetchUploads,
}: {
  upload: FileUpload;
  fetchUploads: () => Promise<void>;
}) {
  const [isPending, startTransition] = React.useTransition();

  const deleteUpload = async () => {
    startTransition(async () => {
      try {
        await fetch(`/api/uploadthing`, {
          method: "DELETE",
          body: JSON.stringify({ urls: [upload.url] }),
        });
        toast.success(`${upload.name} deleted`);
        await fetchUploads();
      } catch (error) {
        console.error("Delete Error:", error);
        toast.error(`Failed to delete ${upload.name}`);
      }
    });
  };

  return (
    <div className="bg-white border rounded-lg overflow-hidden">
      {upload.fileType.startsWith("image/") ? (
        <Image
          src={upload.url}
          alt={upload.name}
          width={400}
          height={200}
          className="w-full h-50 object-cover"
          loading="lazy"
        />
      ) : (
        <video src={upload.url} controls className="w-full h-50 object-cover" />
      )}
      <div className="flex flex-col p-2">
        <p className="text-sm truncate">{upload.name}</p>
        <p className="text-xs text-muted-foreground">
          {formatBytes(upload.fileSize)}
        </p>
        <Button
          variant="destructive"
          size="sm"
          className="mt-2 w-full cursor-pointer"
          onClick={deleteUpload}
          disabled={isPending}
        >
          {isPending ? (
            <>
              <Spinner /> Deleting...
            </>
          ) : (
            "Delete"
          )}
        </Button>
      </div>
    </div>
  );
}

function formatBytes(bytes: number, decimals = 2) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}
