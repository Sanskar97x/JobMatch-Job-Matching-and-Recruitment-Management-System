using Iterative_Project2.Core.Interface;
using Microsoft.Extensions.Configuration;
using System;
using System.IO;
using System.Threading.Tasks;

namespace Iterative_Project2.Infrastructures.Services
{
    /// <summary>
    /// Stores files on the local disk, outside wwwroot so they are never served
    /// directly (downloads must go through the authorized API endpoint).
    /// </summary>
    public class LocalFileStorageService : IFileStorageService
    {
        private readonly string _root;

        public LocalFileStorageService(IConfiguration config)
        {
            var configured = config["FileStorage:RootPath"];
            var root = string.IsNullOrWhiteSpace(configured)
                ? Path.Combine(Directory.GetCurrentDirectory(), "App_Data", "uploads")
                : configured;

            _root = Path.GetFullPath(root);
            Directory.CreateDirectory(_root);
        }

        public async Task<string> SaveAsync(Stream content, string folder, string extension)
        {
            if (!extension.StartsWith('.')) extension = "." + extension;

            // Random name: no collisions, and the user's file name never touches the disk
            var fileName = $"{Guid.NewGuid():N}{extension.ToLowerInvariant()}";
            var key = $"{folder.Trim('/', '\\')}/{fileName}";

            var fullPath = ResolvePath(key);
            Directory.CreateDirectory(Path.GetDirectoryName(fullPath)!);

            if (content.CanSeek) content.Position = 0;
            await using var fs = new FileStream(fullPath, FileMode.CreateNew, FileAccess.Write,
                FileShare.None, 81920, useAsync: true);
            await content.CopyToAsync(fs);

            return key;
        }

        public Task<Stream?> OpenReadAsync(string key)
        {
            var fullPath = ResolvePath(key);
            if (!File.Exists(fullPath)) return Task.FromResult<Stream?>(null);

            Stream stream = new FileStream(fullPath, FileMode.Open, FileAccess.Read,
                FileShare.Read, 81920, useAsync: true);
            return Task.FromResult<Stream?>(stream);
        }

        public Task DeleteAsync(string key)
        {
            var fullPath = ResolvePath(key);
            if (File.Exists(fullPath)) File.Delete(fullPath);
            return Task.CompletedTask;
        }

        // Blocks path traversal like "../../appsettings.json"
        private string ResolvePath(string key)
        {
            if (string.IsNullOrWhiteSpace(key))
                throw new ArgumentException("Invalid storage key.");

            var full = Path.GetFullPath(Path.Combine(_root, key.Replace('/', Path.DirectorySeparatorChar)));
            var rootWithSep = _root.EndsWith(Path.DirectorySeparatorChar)
                ? _root
                : _root + Path.DirectorySeparatorChar;

            if (!full.StartsWith(rootWithSep, StringComparison.Ordinal))
                throw new ArgumentException("Invalid storage key.");

            return full;
        }
    }
}